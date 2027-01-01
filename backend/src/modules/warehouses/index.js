// Warehouse setup (WI-01, S2-15). Only a System Administrator creates and configures them.
const express = require('express');
const User = require('../../models/User');
const Warehouse = require('../../models/Warehouse');
const { visibleWarehouses, VIEW_ROLES } = require('../../services/inventory.service');
const audit = require('../../services/audit.service');
const realtime = require('../../services/realtime');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const { coordinateRules, fromPoint, toPoint } = require('../../models/plugins/geoPoint');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLES, ACCOUNT_STATUS } = require('../../config/roles');

const router = express.Router();
const systemAdminOnly = [authenticate, authorize(ROLES.SYSTEM_ADMIN)];

const fields = {
  name: { type: 'string', required: true, min: 2, max: 120, label: 'Name' },
  address: { type: 'string', required: true, min: 3, max: 300, label: 'Address' },
  ...coordinateRules(true),
  capacity: { type: 'integer', required: true, min: 1, max: 100000000, label: 'Capacity' },
  managerId: { type: 'objectId', required: true, label: 'Manager' },
};

function serialize(w, managers) {
  const manager = managers.get(w.manager.toString());
  return {
    id: w._id.toString(),
    name: w.name,
    address: w.address,
    ...fromPoint(w.location),
    capacity: w.capacity,
    managerId: w.manager.toString(),
    managerName: manager?.name || '',
    active: w.active,
    createdAt: w.createdAt,
  };
}

async function withManagers(warehouses) {
  const users = await User.find({ _id: { $in: warehouses.map((w) => w.manager) } }).select('name').lean();
  const managers = new Map(users.map((u) => [u._id.toString(), u]));
  return warehouses.map((w) => serialize(w, managers));
}

async function toRecord({ name, address, lat, lng, capacity, managerId }, currentId) {
  const nameKey = name.toLowerCase();
  if (await Warehouse.exists({ nameKey, _id: { $ne: currentId } })) nameTaken();
  if (!(await User.exists({ _id: managerId, role: ROLES.WAREHOUSE_MANAGER, status: ACCOUNT_STATUS.ACTIVE }))) {
    throw AppError.badRequest('Choose an active warehouse manager', { managerId: 'Choose an active warehouse manager' });
  }
  return { name, nameKey, address, location: toPoint({ lat, lng }), capacity, manager: managerId };
}

function nameTaken() {
  throw new AppError(409, 'Warehouse name already exists', 'DUPLICATE_NAME', { name: 'Warehouse name already exists' });
}

router.get(
  '/',
  authenticate,
  authorize(VIEW_ROLES),
  asyncHandler(async (req, res) => {
    res.json({ warehouses: await withManagers(await visibleWarehouses(req.user)) });
  })
);

router.post(
  '/',
  systemAdminOnly,
  validate({ body: fields }),
  asyncHandler(async (req, res) => {
    const record = await toRecord(req.body);
    const warehouse = await Warehouse.create({ ...record, createdBy: req.user.id }).catch((err) => {
      if (err.code === 11000) nameTaken();
      throw err;
    });
    await audit.record({ action: 'warehouse.created', module: 'warehouses', recordId: warehouse._id, actor: req.user, details: { name: warehouse.name, capacity: warehouse.capacity }, req });
    await realtime.publish('inventory', 'warehouse_changed');
    res.status(201).json({ warehouse: (await withManagers([warehouse]))[0] });
  })
);

router.put(
  '/:id',
  systemAdminOnly,
  validate({ params: { id: { type: 'objectId', required: true } }, body: fields }),
  asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.findById(req.params.id);
    if (!warehouse) throw AppError.notFound('Warehouse not found');
    warehouse.set(await toRecord(req.body, warehouse._id));
    await warehouse.save().catch((err) => {
      if (err.code === 11000) nameTaken();
      throw err;
    });
    await audit.record({ action: 'warehouse.updated', module: 'warehouses', recordId: warehouse._id, actor: req.user, details: { name: warehouse.name, capacity: warehouse.capacity }, req });
    await realtime.publish('inventory', 'warehouse_changed');
    res.json({ warehouse: (await withManagers([warehouse]))[0] });
  })
);

router.patch(
  '/:id/status',
  systemAdminOnly,
  validate({ params: { id: { type: 'objectId', required: true } }, body: { active: { type: 'boolean', required: true, label: 'Active' } } }),
  asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.findByIdAndUpdate(req.params.id, { active: req.body.active }, { new: true });
    if (!warehouse) throw AppError.notFound('Warehouse not found');
    await audit.record({ action: warehouse.active ? 'warehouse.activated' : 'warehouse.deactivated', module: 'warehouses', recordId: warehouse._id, actor: req.user, details: { name: warehouse.name }, req });
    await realtime.publish('inventory', 'warehouse_changed');
    res.json({ warehouse: (await withManagers([warehouse]))[0] });
  })
);

module.exports = { basePath: '/warehouses', router };
