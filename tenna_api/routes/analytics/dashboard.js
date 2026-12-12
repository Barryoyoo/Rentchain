const express = require('express');
const { db } = require('../../db');
const { authenticate, getAgentPropertyIds, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.get('/analytics/dashboard', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      const query = { owner_id: req.user.user_id, company_id: req.user.company_id };
      const propIdQuery = { property_id: { $in: agentPropIds }, company_id: req.user.company_id };

      const total_properties = await db.collection('properties').countDocuments(query);
      const total_tenants = await db.collection('tenants').countDocuments(propIdQuery);
      const total_transactions = await db.collection('transactions').countDocuments(propIdQuery);
      const verified_properties = await db.collection('properties').countDocuments({ ...query, verification_status: 'verified' });
      const pending_verifications = await db.collection('verifications').countDocuments({ property_id: { $in: agentPropIds }, verification_status: 'pending' });

      const transactions = await db.collection('transactions').find({ ...propIdQuery, status: 'completed' }).toArray();
      const total_revenue = transactions.reduce((s, t) => s + t.amount, 0);
      const pTypes = await db.collection('properties').aggregate([{ $match: query }, { $group: { _id: "$property_type", count: { $sum: 1 } } }]).toArray();

      const sixMonthsAgo = new Date(); sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);
      const monthly = await db.collection('transactions').aggregate([
        { $match: { ...propIdQuery, status: 'completed', created_at: { $gte: sixMonthsAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, revenue: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]).toArray();

      res.json({
        overview: { total_properties, total_tenants, total_transactions, total_revenue, verified_properties, pending_verifications },
        property_distribution: pTypes.map(p => ({ type: p._id, count: p.count })),
        monthly_revenue: monthly.map(m => ({ month: m._id, revenue: m.revenue, transactions: m.count }))
      });

    } else if (req.user.role === 'tenant') {
      const tenant = await getTenantForUser(req.user);
      if (!tenant) return res.json({ overview: { status: 'unlinked', current_rent_due: 0, total_paid: 0 }, property_details: null, monthly_revenue: [] });

      const property = await db.collection('properties').findOne({ property_id: tenant.property_id });
      const transactions = await db.collection('transactions').find({ tenant_id: tenant.tenant_id, status: 'completed' }).toArray();
      const total_paid = transactions.reduce((s, t) => s + t.amount, 0);

      const sixMonthsAgo = new Date(); sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      const monthly = await db.collection('transactions').aggregate([
        { $match: { tenant_id: tenant.tenant_id, status: 'completed', created_at: { $gte: sixMonthsAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, revenue: { $sum: "$amount" } } },
        { $sort: { _id: 1 } }
      ]).toArray();

      res.json({
        overview: { current_rent_due: tenant.rent_amount || 0, total_paid, status: tenant.status || 'active', lease_start: tenant.lease_start_date || 'N/A', lease_end: tenant.lease_end_date || 'N/A', unit: tenant.unit_number || 'N/A', agreement_accepted: tenant.agreement_accepted || false },
        property_details: property ? { title: property.title, location: property.location, type: property.property_type } : null,
        monthly_revenue: monthly.map(m => ({ month: m._id, revenue: m.revenue }))
      });

    } else if (req.user.role === 'admin' || req.user.role === 'superadmin') {
      const isSuper = req.user.role === 'superadmin';
      const companyId = req.user.company_id;
      const query = isSuper ? {} : { company_id: companyId };

      const total_properties = await db.collection('properties').countDocuments(query);
      const total_tenants = await db.collection('tenants').countDocuments(query);
      const total_transactions = await db.collection('transactions').countDocuments(query);
      const total_users = await db.collection('users').countDocuments(query);

      const verified_properties = await db.collection('properties').countDocuments({ ...query, verification_status: 'verified' });
      const pending_verifications = await db.collection('verifications').countDocuments(isSuper ? { verification_status: 'pending' } : { ...query, verification_status: 'pending' });
      const pending_users = await db.collection('users').countDocuments({ ...query, status: 'pending' });

      let total_revenue = 0, monthly_revenue = [], property_distribution = [];
      if (!isSuper) {
        const transactions = await db.collection('transactions').find({ ...query, status: 'completed' }).toArray();
        total_revenue = transactions.reduce((s, t) => s + t.amount, 0);

        const pTypes = await db.collection('properties').aggregate([{ $match: query }, { $group: { _id: "$property_type", count: { $sum: 1 } } }]).toArray();
        property_distribution = pTypes.map(p => ({ type: p._id, count: p.count }));

        const sixMonthsAgo = new Date(); sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);
        const monthly = await db.collection('transactions').aggregate([
          { $match: { ...query, status: 'completed', created_at: { $gte: sixMonthsAgo } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, revenue: { $sum: "$amount" }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } }
        ]).toArray();
        monthly_revenue = monthly.map(m => ({ month: m._id, revenue: m.revenue, transactions: m.count }));
      }

      const pending_verifications_list = await db.collection('verifications').find(isSuper ? { verification_status: 'pending' } : { ...query, verification_status: 'pending' }).sort({ created_at: -1 }).limit(5).toArray();
      for (const v of pending_verifications_list) {
        const p = await db.collection('properties').findOne({ property_id: v.property_id });
        v.property_title = p?.title || 'Unknown';
      }

      let companies_growth = [];
      if (isSuper) {
        const sixMonthsAgo = new Date(); sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);
        const growth = await db.collection('companies').aggregate([
          { $match: { created_at: { $gte: sixMonthsAgo } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$created_at" } }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } }
        ]).toArray();
        companies_growth = growth.map(g => ({ month: g._id, agencies: g.count }));
      }

      res.json({
        overview: { total_properties, total_tenants, total_transactions, total_users, total_revenue, verified_properties, pending_verifications, pending_users },
        property_distribution, monthly_revenue, companies_growth, pending_verifications_list
      });
    } else {
      res.json({ overview: { status: 'restricted' } });
    }
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;