// Health checks for the three modules (S1-2): the API itself, its database and the AI service.
const express = require('express');
const mongoose = require('mongoose');
const config = require('../../config/env');
const asyncHandler = require('../../utils/asyncHandler');

const router = express.Router();
const startedAt = new Date();

async function checkAiService() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${config.aiServiceUrl}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok ? 'up' : 'down';
  } catch {
    return 'down';
  }
}

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const db = mongoose.connection.readyState === 1 ? 'up' : 'down';
    const body = { status: db === 'up' ? 'ok' : 'degraded', service: 'reliefgrid-api', db, startedAt };
    if (req.query.deep === 'true') body.aiService = await checkAiService();
    res.status(db === 'up' ? 200 : 503).json(body);
  })
);

module.exports = { basePath: '', router };
