// routes/sync.js
const express = require('express');
const router = express.Router();
const db = require('../models/db');
const { verifyToken } = require('../middleware/auth');

// Recibir lotes sincronizados desde cliente offline.
// Body: { type: 'attendance', payload: [{...}, ...] }
router.post('/', verifyToken, (req, res) => {
  const { type, payload } = req.body;
  if (!type || !payload) return res.status(400).json({ error: 'type y payload requeridos' });

  if (type === 'attendance') {
    const stmt = db.prepare(`INSERT INTO attendance (student_id,date,status,observation,recorded_by,synced) VALUES (?,?,?,?,?,1)`);
    db.serialize(() => {
      for (const item of payload) {
        stmt.run([item.student_id, item.date, item.status, item.observation || '', item.recorded_by || null]);
      }
      stmt.finalize(err => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ ok: true });
      });
    });
  } else {
    db.run(`INSERT INTO sync_queue (type,payload) VALUES (?,?)`, [type, JSON.stringify(payload)], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ queued: true, id: this.lastID });
    });
  }
});

module.exports = router;
