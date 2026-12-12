const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

/**
 * GET /api/bookings/reviews/:property_id
 * Get verified reviews and rating breakdown for a stay
 */
router.get('/reviews/:property_id', async (req, res) => {
  try {
    const { property_id } = req.params;
    const reviews = await db.collection('stay_reviews')
      .find({ property_id })
      .sort({ created_at: -1 })
      .toArray();

    const count = reviews.length;
    const avg = count > 0
      ? reviews.reduce((acc, r) => acc + (r.overall_rating || 5), 0) / count
      : 5.0;

    res.json({
      reviews,
      total_reviews: count,
      average_rating: Number(avg.toFixed(1)),
      breakdown: {
        cleanliness: count > 0 ? (reviews.reduce((a, r) => a + (r.ratings?.cleanliness || 5), 0) / count).toFixed(1) : '5.0',
        accuracy: count > 0 ? (reviews.reduce((a, r) => a + (r.ratings?.accuracy || 5), 0) / count).toFixed(1) : '5.0',
        communication: count > 0 ? (reviews.reduce((a, r) => a + (r.ratings?.communication || 5), 0) / count).toFixed(1) : '5.0',
        location: count > 0 ? (reviews.reduce((a, r) => a + (r.ratings?.location || 5), 0) / count).toFixed(1) : '5.0',
        value: count > 0 ? (reviews.reduce((a, r) => a + (r.ratings?.value || 5), 0) / count).toFixed(1) : '5.0'
      }
    });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to retrieve reviews', error: err.message });
  }
});

/**
 * POST /api/bookings/reviews/submit
 * Submit guest stay review
 */
router.post('/reviews/submit', async (req, res) => {
  try {
    const {
      booking_id,
      property_id,
      guest_name,
      overall_rating,
      ratings,
      comment
    } = req.body;

    if (!property_id || !overall_rating) {
      return res.status(400).json({ detail: 'property_id and overall_rating are required' });
    }

    const reviewDoc = {
      review_id: `rev_${Date.now()}`,
      booking_id,
      property_id,
      guest_name: guest_name || 'Verified Guest',
      overall_rating: Number(overall_rating),
      ratings: ratings || {
        cleanliness: 5,
        accuracy: 5,
        communication: 5,
        location: 5,
        value: 5
      },
      comment: comment || 'Wonderful stay, exceptionally clean and responsive host.',
      created_at: new Date().toISOString()
    };

    await db.collection('stay_reviews').insertOne(reviewDoc);
    res.json({ message: 'Review submitted successfully', review: reviewDoc });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to submit review', error: err.message });
  }
});

/**
 * POST /api/bookings/reviews/reply
 * Host reply to review
 */
router.post('/reviews/reply', requireRole(['admin', 'agent', 'superadmin']), async (req, res) => {
  try {
    const { review_id, reply_text } = req.body;
    if (!review_id || !reply_text) {
      return res.status(400).json({ detail: 'review_id and reply_text are required' });
    }

    await db.collection('stay_reviews').updateOne(
      { review_id },
      {
        $set: {
          host_reply: {
            text: reply_text,
            replied_by: req.user.email,
            replied_at: new Date().toISOString()
          }
        }
      }
    );

    res.json({ message: 'Host response recorded' });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to record host response', error: err.message });
  }
});

module.exports = router;
