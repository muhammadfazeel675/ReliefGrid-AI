// Express application (NFR-07). Feature modules live in src/modules/<name>/index.js and are
// loaded automatically, so a module can be added, tested or replaced without editing this file.
// Cross-cutting middleware lives in src/middleware/global/*.js and is applied in filename order.
const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const { sanitizeRequest } = require('./middleware/validate');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function loadDir(dir, file) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .sort()
    .map((name) => (file ? path.join(dir, name, file) : path.join(dir, name)))
    .filter((p) => fs.existsSync(p) && p.endsWith('.js'))
    .map((p) => require(p));
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  for (const applyGlobal of loadDir(path.join(__dirname, 'middleware', 'global'))) {
    applyGlobal(app);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || config.corsOrigins.includes(origin)),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  const modules = loadDir(path.join(__dirname, 'modules'), 'index.js');
  for (const mod of modules) {
    if (typeof mod.setup === 'function') mod.setup();
    if (mod.router) app.use(`/api${mod.basePath || ''}`, mod.router);
  }

  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
