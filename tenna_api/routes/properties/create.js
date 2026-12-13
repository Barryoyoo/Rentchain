const express = require('express');
const { db } = require('../../db');
const { generateUUID, updatePropertyStatus, sendNotificationEmail } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.post('/properties', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const { title, description, location, price, property_type, amenities, rooms, status } = req.body;

    // Enforce subscription property limits
    const company = await db.collection('companies').findOne({ company_id: req.user.company_id });
    const tier = company?.tier || 'landlord'; // Default to single landlord tier if not set

    const count = await db.collection('properties').countDocuments({
      company_id: req.user.company_id,
      status: { $ne: 'deleted' }
    });

    let limit = 1;
    if (tier === 'basic_agency') limit = 10;
    else if (tier === 'enterprise_agency' || tier === 'agency') limit = Infinity;

    if (count >= limit) {
      return res.status(400).json({
        detail: `Property limit of ${limit} reached for tier: ${tier}. Please contact administration to upgrade.`
      });
    }

    const propertyId = generateUUID('prop');

    const structuredRooms = (rooms || []).map((r, index) => ({
      room_id: `room_${propertyId}_${index}`,
      room_number: r.room_number.toString(),
      status: r.status || 'vacant',
      tenant_id: r.tenant_id || null
    }));

    const isSuperAdmin = req.user.role === 'superadmin';
    const initialStatus = isSuperAdmin ? (status || 'available') : 'pending_review';
    const initialVerificationStatus = isSuperAdmin ? 'verified' : 'pending';

    const doc = {
      property_id: propertyId,
      company_id: req.user.company_id,
      owner_id: req.user.user_id,
      title, description, location,
      price: parseFloat(price),
      property_type,
      amenities: amenities || [],
      rooms: structuredRooms,
      status: initialStatus,
      verification_status: initialVerificationStatus,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('properties').insertOne(doc);

    if (doc.status === 'pending_review') {
      await db.collection('verifications').insertOne({
        verification_id: generateUUID('ver'),
        property_id: propertyId,
        company_id: req.user.company_id,
        title_deed_number: req.body.title_deed_number || 'Pending Submission',
        documents: req.body.documents || [],
        verification_status: 'pending',
        submitted_by: req.user.user_id,
        created_at: new Date(),
        updated_at: new Date()
      });

      const superAdminEmail = process.env.ADMIN_EMAIL;
      if (superAdminEmail) {
        sendNotificationEmail({
          to: superAdminEmail,
          subject: `New Property Pending Verification: ${title}`,
          badge: 'Verification Required',
          title: 'New Property Submitted for Review',
          message: `<strong>${req.user.name || req.user.email}</strong> (${company?.name || 'Agency'}) submitted <strong>${title}</strong> in <strong>${location || 'Kenya'}</strong> for SuperAdmin verification.`,
          ctaText: 'Review Verifications',
          ctaPath: '/dashboard/verifications'
        }).catch(() => {});
      }

      if (req.user.email) {
        sendNotificationEmail({
          to: req.user.email,
          subject: `Property Submitted for Review: ${title}`,
          badge: 'Pending SuperAdmin Review',
          title: 'Property Received',
          message: `Your property <strong>${title}</strong> has been submitted and is awaiting verification by the Tenna SuperAdmin team. You will receive an email once it is approved.`,
          ctaText: 'View Portfolio',
          ctaPath: '/dashboard/properties'
        }).catch(() => {});
      }
    }

    await updatePropertyStatus(propertyId);
    try {
      const { cache } = require('../../utils/cache');
      cache.invalidatePrefix('public_prop:').catch(() => {});
    } catch {}
    const { _id, ...ret } = doc; res.json(ret);
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;