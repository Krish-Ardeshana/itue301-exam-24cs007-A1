const mongoose = require('mongoose');

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required'],
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer ID is required'],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub is required'],
    },
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
    },
    recipientAddress: {
      type: String,
      required: [true, 'Recipient address is required'],
      trim: true,
    },
    destinationPincode: {
      type: String,
      required: [true, 'Destination pincode is required'],
      match: [/^\d{6}$/, 'Destination pincode must be exactly 6 digits'],
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight in kg is required'],
      min: [0.1, 'Minimum parcel weight is 0.1 kg'],
      max: [30, 'Maximum parcel weight is 30 kg'],
    },
    isExpress: {
      type: Boolean,
      default: false,
    },
    charge: {
      type: Number,
      required: [true, 'Parcel charge is required'],
      min: [0, 'Charge cannot be negative'],
    },
    status: {
      type: String,
      enum: [
        'Booked',
        'PickedUp',
        'InTransit',
        'OutForDelivery',
        'Delivered',
        'Cancelled',
      ],
      default: 'Booked',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast customer parcel history queries
parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema);
