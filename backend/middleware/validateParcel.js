/**
 * Validates parcel booking request payload before hitting the controller.
 */
const validateParcel = (req, res, next) => {
  const {
    originHubId,
    recipientName,
    recipientAddress,
    destinationPincode,
    weightKg,
  } = req.body;

  const errors = [];

  if (!originHubId) {
    errors.push('Origin hub is required.');
  }

  if (!recipientName || typeof recipientName !== 'string' || !recipientName.trim()) {
    errors.push('Recipient name is required.');
  }

  if (
    !recipientAddress ||
    typeof recipientAddress !== 'string' ||
    !recipientAddress.trim()
  ) {
    errors.push('Recipient address is required.');
  }

  if (!destinationPincode || !/^\d{6}$/.test(String(destinationPincode).trim())) {
    errors.push('Destination pincode must be a valid 6-digit number.');
  }

  const weight = Number(weightKg);
  if (Number.isNaN(weight) || weight < 0.1 || weight > 30) {
    errors.push('Parcel weight must be between 0.1 kg and 30 kg.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  next();
};

module.exports = validateParcel;
