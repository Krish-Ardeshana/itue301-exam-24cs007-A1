const parcelEvents = require('../events/parcelEvents');

/**
 * Registers background event listeners for parcel lifecycle events.
 */
const registerNotificationListeners = () => {
  parcelEvents.on('parcel-booked', async (parcel) => {
    const startTime = new Date().toISOString();
    console.log(
      `[NOTIFY] start | ${startTime} | Sending SMS for trackingId=${parcel.trackingId} to recipient=${parcel.recipientName}`
    );

    try {
      // Simulate an external SMS gateway call taking 2 seconds
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const doneTime = new Date().toISOString();
      console.log(
        `[NOTIFY] done  | ${doneTime} | SMS sent for trackingId=${parcel.trackingId} (charge=₹${parcel.charge})`
      );
    } catch (error) {
      // Catch listener errors so background failures never crash the server
      console.error(
        `[NOTIFY] error | ${new Date().toISOString()} | Failed for trackingId=${parcel.trackingId}:`,
        error.message
      );
    }
  });
};

module.exports = registerNotificationListeners;
