const mongoose = require('mongoose');

const DEFAULT_SKILLS = ['First aid', 'Medical', 'Driving', 'Search and rescue', 'Logistics', 'Cooking', 'Translation', 'Counselling', 'Construction', 'IT support'];

// Skills offered on the volunteer form; the System Administrator maintains the list (VS-01).
const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    key: { type: String, required: true, unique: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

skillSchema.statics.list = async function list({ activeOnly = false } = {}) {
  if (!(await this.estimatedDocumentCount())) {
    await this.bulkWrite(
      DEFAULT_SKILLS.map((name) => ({
        updateOne: { filter: { key: name.toLowerCase() }, update: { $setOnInsert: { name, active: true } }, upsert: true },
      })),
      { ordered: false }
    );
  }
  return this.find(activeOnly ? { active: true } : {}).sort({ name: 1 }).lean();
};

module.exports = mongoose.models.Skill || mongoose.model('Skill', skillSchema);
