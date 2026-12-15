// In-process event bus so modules can react to each other without importing each other (NFR-07).
// Example: the accounts module emits "user.created" and the verification module sends the email.
const { EventEmitter } = require('events');

const bus = new EventEmitter();
bus.setMaxListeners(50);

// Runs every listener for an event and waits for async ones to finish.
async function emitAsync(event, payload) {
  const listeners = bus.listeners(event);
  for (const listener of listeners) {
    await listener(payload);
  }
}

module.exports = { bus, emitAsync };
