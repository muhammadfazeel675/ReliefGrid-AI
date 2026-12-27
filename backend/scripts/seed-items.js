// Fills the relief item catalogue (S2-25). Safe to run again: existing codes are left alone.
// Usage: `npm run seed:items` with MONGODB_URI set in backend/.env.
const config = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const Item = require('../src/models/Item');

// [name, category, unit, low-stock threshold]
const CATALOGUE = [
  ['Rice 10 kg', 'Food', 'bags', 50],
  ['Rice 25 kg', 'Food', 'bags', 30],
  ['Wheat flour 10 kg', 'Food', 'bags', 50],
  ['Wheat flour 20 kg', 'Food', 'bags', 30],
  ['Lentils 1 kg', 'Food', 'packs', 50],
  ['Chickpeas 1 kg', 'Food', 'packs', 40],
  ['Cooking oil 1 L', 'Food', 'bottles', 40],
  ['Cooking oil 5 L', 'Food', 'cans', 20],
  ['Sugar 1 kg', 'Food', 'packs', 40],
  ['Salt 800 g', 'Food', 'packs', 30],
  ['Tea 500 g', 'Food', 'packs', 20],
  ['Milk powder 1 kg', 'Food', 'packs', 30],
  ['Infant formula 400 g', 'Food', 'tins', 30],
  ['High-energy biscuits', 'Food', 'cartons', 20],
  ['Dates 1 kg', 'Food', 'packs', 20],
  ['Drinking water 1.5 L', 'Water', 'bottles', 200],
  ['Drinking water 19 L', 'Water', 'bottles', 50],
  ['Water purification tablets', 'Water', 'strips', 100],
  ['Jerry can 20 L', 'Water', 'pieces', 30],
  ['Family tent', 'Shelter', 'pieces', 20],
  ['Tarpaulin 4x6 m', 'Shelter', 'pieces', 40],
  ['Blanket', 'Shelter', 'pieces', 100],
  ['Sleeping mat', 'Shelter', 'pieces', 80],
  ['Mosquito net', 'Shelter', 'pieces', 80],
  ['Rope 30 m', 'Shelter', 'rolls', 20],
  ['Solar lantern', 'Shelter', 'pieces', 30],
  ['First aid kit', 'Medical', 'kits', 25],
  ['Paracetamol 500 mg', 'Medical', 'strips', 100],
  ['Oral rehydration salts', 'Medical', 'sachets', 200],
  ['Bandage roll', 'Medical', 'rolls', 60],
  ['Antiseptic solution 500 ml', 'Medical', 'bottles', 30],
  ['Disposable gloves', 'Medical', 'boxes', 30],
  ['Surgical masks', 'Medical', 'boxes', 30],
  ['Stretcher', 'Medical', 'pieces', 5],
  ['Hygiene kit', 'Hygiene', 'kits', 50],
  ['Soap bar', 'Hygiene', 'pieces', 100],
  ['Sanitary pads', 'Hygiene', 'packs', 60],
  ['Baby diapers', 'Hygiene', 'packs', 50],
  ['Bucket 15 L', 'Hygiene', 'pieces', 30],
  ['Men’s clothing set', 'Clothing', 'sets', 40],
  ['Women’s clothing set', 'Clothing', 'sets', 40],
  ['Children’s clothing set', 'Clothing', 'sets', 40],
  ['Winter jacket', 'Clothing', 'pieces', 40],
  ['Rubber boots', 'Clothing', 'pairs', 30],
  ['Kitchen set', 'Household', 'sets', 20],
];

async function seedItems() {
  const result = await Item.bulkWrite(
    CATALOGUE.map(([name, category, unit, lowStockThreshold], i) => ({
      updateOne: {
        filter: { itemCode: `ITM-${String(i + 1).padStart(4, '0')}` },
        update: { $setOnInsert: { name, category, unit, lowStockThreshold } },
        upsert: true,
      },
    }))
  );
  return { added: result.upsertedCount, total: CATALOGUE.length };
}

if (require.main === module) {
  (async () => {
    await connectDB(config.mongoUri);
    const { added, total } = await seedItems();
    console.log(`Item catalogue: ${added} added, ${total - added} already there`);
    await disconnectDB();
  })().catch(async (err) => {
    console.error(err.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
}

module.exports = { seedItems, CATALOGUE };
