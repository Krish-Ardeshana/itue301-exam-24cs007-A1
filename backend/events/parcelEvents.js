const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

// Export one shared EventEmitter instance across the application
const parcelEvents = new ParcelEvents();

module.exports = parcelEvents;
