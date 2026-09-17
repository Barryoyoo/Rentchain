const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

/**
 * GET /api/bookings/turnover/:property_id
 * Retrieve housekeeping tasks, turnover history, and checklist status
 */
router.get('/turnover/:property_id', async (req, res) => {
  try {
    const { property_id } = req.params;
    const tasks = await db.collection('turnover_tasks')
      .find({ property_id })
      .sort({ created_at: -1 })
      .limit(20)
      .toArray();

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ detail: 'Failed to fetch turnover tasks', error: err.message });
  }
});

/**
 * POST /api/bookings/turnover/complete
 * Submit completed turnover inspection with checklist and before/after photos
 */
router.post('/turnover/complete', requireRole(['admin', 'agent', 'superadmin']), async (req, res) => {
  try {
    const {
      task_id,
      property_id,
      housekeeper_name,
      checklist_items,
      inspection_photos,
      unit_ready_status,
      notes
    } = req.body;

    const record = {
      task_id: task_id || `turnover_${Date.now()}`,
      property_id,
      housekeeper_name: housekeeper_name || req.user.email,
      checklist_items: checklist_items || {
        fresh_linens_fitted: true,
        towels_toiletries_stocked: true,
        kitchen_cookware_cleaned: true,
        trash_emptied: true,
        appliances_inspected: true,
        keypad_lock_tested: true
      },
      inspection_photos: inspection_photos || [],
      unit_ready_status: unit_ready_status || 'ready_for_guest',
      completed_by: req.user.email,
      completed_at: new Date().toISOString(),
      notes: notes || 'Turnover completed to standard.'
    };

    await db.collection('turnover_tasks').insertOne(record);

    // Update property turnover status
    await db.collection('properties').updateOne(
      { property_id },
      { $set: { last_turnover_at: record.completed_at, cleaning_status: 'inspected_clean' } }
    );

    res.json({ message: 'Turnover inspection completed and signed off', record });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to record turnover inspection', error: err.message });
  }
});

module.exports = router;
