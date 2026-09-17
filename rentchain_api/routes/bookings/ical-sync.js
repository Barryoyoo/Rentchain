const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();
const axios = require('axios');

/**
 * GET /api/bookings/ical/:property_id.ics
 * Export RentChain bookings as standard iCalendar feed (RFC 5545) for Airbnb & Booking.com
 */
router.get('/ical/:property_id.ics', async (req, res) => {
  try {
    const { property_id } = req.params;
    const bookings = await db.collection('bookings')
      .find({ property_id, status: { $in: ['confirmed', 'paid'] } })
      .toArray();

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//RentChain 254//BnB iCal Sync Engine//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:RentChain Stay - ${property_id}`
    ];

    bookings.forEach(b => {
      const start = new Date(b.check_in_date).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const end = new Date(b.check_out_date).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

      lines.push(
        'BEGIN:VEVENT',
        `UID:rc_stay_${b._id || b.booking_id}@rentchain.co.ke`,
        `DTSTAMP:${now}`,
        `DTSTART:${start}`,
        `DTEND:${end}`,
        `SUMMARY:Reserved - RentChain Guest (${b.guest_name || 'Guest'})`,
        `DESCRIPTION:Stay Booking ID: ${b.booking_id || b._id} via RentChain`,
        'STATUS:CONFIRMED',
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="rentchain_stay_${property_id}.ics"`);
    res.send(lines.join('\r\n'));
  } catch (err) {
    res.status(500).json({ detail: 'Failed to generate iCal feed', error: err.message });
  }
});

/**
 * POST /api/bookings/ical/sync-external
 * Sync external Airbnb / Booking.com / Vrbo iCal URLs
 */
router.post('/ical/sync-external', requireRole(['admin', 'agent', 'superadmin']), async (req, res) => {
  try {
    const { property_id, ical_url, platform_name } = req.body;
    if (!property_id || !ical_url) {
      return res.status(400).json({ detail: 'property_id and ical_url are required' });
    }

    // Fetch external iCal file
    const response = await axios.get(ical_url, { timeout: 10000 });
    const icsText = response.data;

    // Parse simple VEVENT blocks
    const events = [];
    const eventBlocks = icsText.split('BEGIN:VEVENT');

    for (let i = 1; i < eventBlocks.length; i++) {
      const block = eventBlocks[i];
      const startMatch = block.match(/DTSTART(?:;VALUE=DATE)?:([0-9T]+Z?)/);
      const endMatch = block.match(/DTEND(?:;VALUE=DATE)?:([0-9T]+Z?)/);
      const summaryMatch = block.match(/SUMMARY:(.*)/);

      if (startMatch && endMatch) {
        const rawStart = startMatch[1];
        const rawEnd = endMatch[1];

        // Format YYYYMMDD to Date
        const startDate = `${rawStart.slice(0, 4)}-${rawStart.slice(4, 6)}-${rawStart.slice(6, 8)}`;
        const endDate = `${rawEnd.slice(0, 4)}-${rawEnd.slice(4, 6)}-${rawEnd.slice(6, 8)}`;

        events.push({
          property_id,
          source: platform_name || 'External OTA (Airbnb/Booking.com)',
          check_in_date: startDate,
          check_out_date: endDate,
          summary: summaryMatch ? summaryMatch[1].trim() : 'External Reservation',
          synced_at: new Date().toISOString(),
          status: 'external_blocked'
        });
      }
    }

    // Upsert synced external blocks
    if (events.length > 0) {
      await db.collection('external_calendar_syncs').deleteMany({ property_id, source: platform_name || 'External OTA' });
      await db.collection('external_calendar_syncs').insertMany(events);
    }

    res.json({
      message: `Successfully synchronized ${events.length} external dates from ${platform_name || 'calendar'}`,
      synced_events_count: events.length,
      synced_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to sync external iCal calendar', error: err.message });
  }
});

module.exports = router;
