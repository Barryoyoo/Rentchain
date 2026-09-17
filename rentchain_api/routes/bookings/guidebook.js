const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

/**
 * GET /api/bookings/guidebook/:property_id
 * Retrieve guest digital guidebook, Wi-Fi QR, house rules, and local recommendations
 */
router.get('/guidebook/:property_id', async (req, res) => {
  try {
    const { property_id } = req.params;
    let guidebook = await db.collection('property_guidebooks').findOne({ property_id }, { projection: { _id: 0 } });

    if (!guidebook) {
      // Default curated Kenya BnB guidebook template
      guidebook = {
        property_id,
        wifi_ssid: 'RentChain_Guest_5G',
        wifi_password: 'SafariStay2026!',
        check_in_time: '14:00',
        check_out_time: '10:00',
        house_rules: [
          'No smoking indoors (balcony / dedicated outdoor zones only)',
          'Quiet hours strictly between 10:00 PM and 7:00 AM',
          'Turn off geyser water heaters and air conditioning when leaving the unit',
          'Only registered guests permitted on property overnight'
        ],
        appliances: [
          { name: 'Water Heater / Geyser', instruction: 'Switch on 20 minutes before shower using the marked switch next to the bathroom door.' },
          { name: 'Smart TV & Streaming', instruction: 'Pre-loaded with Netflix, Prime Video, and YouTube. Sign in with Guest Profile 1.' },
          { name: 'Induction Cooktop', instruction: 'Ensure cookware is placed before selecting power level (1-9).' },
          { name: 'Refuse / Trash Disposal', instruction: 'Place tied trash bags in the garbage shoot located at the end of the corridor.' }
        ],
        local_spots: [
          { name: '24h QuickMart Supermarket', category: 'Groceries', distance: '350m', note: 'Fresh bakery & deli items available 24/7' },
          { name: 'Goodlife Pharmacy', category: 'Chemist', distance: '500m', note: 'Open until 11:00 PM daily' },
          { name: 'Java House & Artcaffé', category: 'Coffee & Dining', distance: '600m', note: 'Fast Wi-Fi and breakfast' },
          { name: 'Nairobi National Park Gate', category: 'Attractions', distance: '15 min drive', note: 'Morning & evening game drives' }
        ],
        emergency_contacts: {
          caretaker_phone: '+254712345678',
          security_desk: 'Ext. 101',
          police_helpline: '999 / 112'
        }
      };
    }

    res.json(guidebook);
  } catch (err) {
    res.status(500).json({ detail: 'Failed to fetch digital guidebook', error: err.message });
  }
});

/**
 * POST /api/bookings/guidebook/update
 * Update digital guidebook details
 */
router.post('/guidebook/update', requireRole(['admin', 'agent', 'superadmin']), async (req, res) => {
  try {
    const { property_id, ...updates } = req.body;
    if (!property_id) {
      return res.status(400).json({ detail: 'property_id is required' });
    }

    await db.collection('property_guidebooks').updateOne(
      { property_id },
      { $set: { ...updates, updated_at: new Date().toISOString() } },
      { upsert: true }
    );

    res.json({ message: 'Digital guidebook updated successfully', property_id });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to update digital guidebook', error: err.message });
  }
});

module.exports = router;
