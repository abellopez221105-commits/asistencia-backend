// routes/reports.js
const express = require('express');
const router = express.Router();
const db = require('../models/db');
const { Parser } = require('json2csv');
const { verifyToken } = require('../middleware/auth');

// generar reporte CSV por rango de fechas
router.get('/attendance-csv', verifyToken, (req, res) => {
  const { from, to, course } = req.query;
  let sql = `SELECT a.date, s.name as student, s.course, a.status, a.observation FROM attendance a JOIN students s ON a.student_id=s.id`;
  const params = [];
  const clauses = [];
  if (from) { clauses.push("date(a.date) >= date(?)"); params.push(from); }
  if (to) { clauses.push("date(a.date) <= date(?)"); params.push(to); }
  if (course) { clauses.push("s.course = ?"); params.push(course); }
  if (clauses.length) sql += ' WHERE ' + clauses.join(' AND ');
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const fields = ['date','student','course','status','observation'];
    const parser = new Parser({ fields });
    const csv = parser.parse(rows);
    res.header('Content-Type','text/csv');
    res.attachment('attendance_report.csv');
    res.send(csv);
  });
});

module.exports = router;
