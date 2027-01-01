const mongoose = require('mongoose');

// Atomic counters behind readable ids such as INC-2026-00001 and RG-2026-00012.
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

async function nextId(prefix, date = new Date()) {
  const scope = `${prefix}-${date.getUTCFullYear()}`;
  const bump = () => Counter.findOneAndUpdate({ _id: scope }, { $inc: { seq: 1 } }, { new: true, upsert: true }).lean();
  let counter;
  try {
    counter = await bump();
  } catch (err) {
    // Two first-ever calls can both try to insert the counter; the loser simply retries.
    if (err.code !== 11000) throw err;
    counter = await bump();
  }
  return `${scope}-${String(counter.seq).padStart(5, '0')}`;
}

module.exports = Counter;
module.exports.nextId = nextId;
