const express = require('express');
const Hub = require('../models/Hub');
const hubCache = require('../config/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const HUBS_CACHE_KEY = 'all_hubs';

/**
 * GET /api/v1/hubs
 * Returns all hubs, cached in memory for 60 seconds using node-cache.
 * Sets X-Cache: HIT or MISS header.
 */
router.get('/', async (req, res, next) => {
  try {
    const cachedHubs = hubCache.get(HUBS_CACHE_KEY);

    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedHubs.length,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUBS_CACHE_KEY, hubs);

    res.set('X-Cache', 'MISS');
    res.status(200).json({
      success: true,
      count: hubs.length,
      hubs,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to update a hub (e.g., toggle operational status).
 * Invalidates the hubs cache after updating.
 */
router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const allowedUpdates = {};
    if (req.body.name !== undefined) allowedUpdates.name = req.body.name;
    if (req.body.city !== undefined) allowedUpdates.city = req.body.city;
    if (req.body.pincode !== undefined) allowedUpdates.pincode = req.body.pincode;
    if (req.body.isOperational !== undefined) {
      allowedUpdates.isOperational = Boolean(req.body.isOperational);
    }

    const updatedHub = await Hub.findByIdAndUpdate(
      req.params.id,
      allowedUpdates,
      { new: true, runValidators: true }
    );

    if (!updatedHub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    // Invalidate cache so the next GET /api/v1/hubs gets fresh data
    hubCache.del(HUBS_CACHE_KEY);

    res.status(200).json({
      success: true,
      hub: updatedHub,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
