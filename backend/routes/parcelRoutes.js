const express = require('express');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

// Forward-only delivery status sequence
const STATUS_ORDER = [
  'Booked',
  'PickedUp',
  'InTransit',
  'OutForDelivery',
  'Delivered',
];

/**
 * Generates a unique tracking ID like SP-20261208-A1B2C3.
 */
const generateTrackingId = () => {
  const timestampPart = Date.now().toString(36).toUpperCase();
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SP-${timestampPart}-${randomPart}`;
};

/**
 * Calculates parcel charge on the backend:
 * ₹50 + ₹20 * weightKg, multiplied by 1.5 for express, rounded to nearest rupee.
 */
const calculateCharge = (weightKg, isExpress) => {
  const base = 50 + 20 * Number(weightKg);
  const total = isExpress ? base * 1.5 : base;
  return Math.round(total);
};

/**
 * POST /api/v1/parcels
 * Books a new parcel for the authenticated customer.
 */
router.post('/', authGuard, validateParcel, async (req, res, next) => {
  try {
    const {
      originHubId,
      recipientName,
      recipientAddress,
      destinationPincode,
      weightKg,
      isExpress = false,
    } = req.body;

    // Validate origin hub exists and is operational
    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Selected origin hub was not found.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: `Origin hub "${hub.name}" is currently non-operational. Please choose another hub.`,
      });
    }

    const charge = calculateCharge(weightKg, Boolean(isExpress));
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      recipientName: recipientName.trim(),
      recipientAddress: recipientAddress.trim(),
      destinationPincode: String(destinationPincode).trim(),
      weightKg: Number(weightKg),
      isExpress: Boolean(isExpress),
      charge,
      status: 'Booked',
    });

    // Populate hub info for the response
    await parcel.populate('originHubId', 'name city pincode isOperational');

    // Emit parcel-booked event without waiting for the 2-second notification
    parcelEvents.emit('parcel-booked', parcel);

    res.status(201).json({
      success: true,
      parcel,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/parcels/my
 * Lists all parcels belonging to the authenticated customer, with originHubId populated.
 */
router.get('/my', authGuard, async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate('originHubId', 'name city pincode isOperational')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/parcels
 * Agent-only route to view all parcels in the system for status management.
 */
router.get('/', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .populate('originHubId', 'name city pincode isOperational')
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner-only route to cancel a parcel if it is still in 'Booked' status.
 */
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    // Only the customer who booked the parcel can cancel it
    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own parcels.',
      });
    }

    if (parcel.status !== 'Booked') {
      return res.status(409).json({
        success: false,
        message: `Cannot cancel parcel because its current status is "${parcel.status}". Only parcels in "Booked" status can be cancelled.`,
      });
    }

    parcel.status = 'Cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city pincode isOperational');

    res.status(200).json({
      success: true,
      parcel,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only route to advance a parcel's delivery status forward.
 */
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const { status: newStatus } = req.body;

    if (!newStatus || !STATUS_ORDER.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed delivery statuses: ${STATUS_ORDER.join(', ')}`,
      });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.status === 'Cancelled' || parcel.status === 'Delivered') {
      return res.status(409).json({
        success: false,
        message: `Cannot update status of a parcel that is already "${parcel.status}".`,
      });
    }

    const currentIndex = STATUS_ORDER.indexOf(parcel.status);
    const nextIndex = STATUS_ORDER.indexOf(newStatus);

    if (nextIndex <= currentIndex) {
      return res.status(409).json({
        success: false,
        message: `Invalid transition from "${parcel.status}" to "${newStatus}". Status can only move forward.`,
      });
    }

    parcel.status = newStatus;
    await parcel.save();
    await parcel.populate('originHubId', 'name city pincode isOperational');
    await parcel.populate('customerId', 'name email');

    res.status(200).json({
      success: true,
      parcel,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
