const express = require('express');
const router = express.Router();
const db = require('../models/db');

// Registrar estudiante
router.post('/students', (req, res) => {
  const { name, grade_id } = req.body;
  if (!name || !grade_id)
    return res.status(400).json({ error: 'Faltan datos' });

  db.run(
    'INSERT INTO students (name, grade_id) VALUES (?, ?)',
    [name, grade_id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, name, grade_id });
    }
  );
});

// Listar estudiantes con su grado
router.get('/students', (req, res) => {
  db.all(
    `SELECT s.id, s.name, g.name AS grade, g.level AS level
     FROM students s
     LEFT JOIN grades g ON s.grade_id = g.id
     ORDER BY g.level, g.name, s.name`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Filtro de asistencia por grado
router.get('/attendance/:grade_id', (req, res) => {
  const { grade_id } = req.params;
  db.all(
    `SELECT a.id, s.name AS student, g.name AS grade, a.date, a.status
     FROM attendance a
     INNER JOIN students s ON a.student_id = s.id
     INNER JOIN grades g ON s.grade_id = g.id
     WHERE g.id = ?
     ORDER BY a.date DESC`,
    [grade_id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Reporte general de asistencia (todos los grados)
router.get('/reports', (req, res) => {
  const query = `
    SELECT g.name AS grade, s.name AS student,
           SUM(CASE WHEN a.status = 'Presente' THEN 1 ELSE 0 END) AS asistencias,
           SUM(CASE WHEN a.status = 'Tarde' THEN 1 ELSE 0 END) AS tardanzas
    FROM attendance a
    INNER JOIN students s ON a.student_id = s.id
    INNER JOIN grades g ON s.grade_id = g.id
    GROUP BY s.id
    ORDER BY g.level, g.name, s.name;
  `;

  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Reporte filtrado por grado específico
router.get('/reports/:grade_id', (req, res) => {
  const { grade_id } = req.params;

  const query = `
    SELECT g.name AS grade, s.name AS student,
           SUM(CASE WHEN a.status = 'Presente' THEN 1 ELSE 0 END) AS asistencias,
           SUM(CASE WHEN a.status = 'Tarde' THEN 1 ELSE 0 END) AS tardanzas
    FROM attendance a
    INNER JOIN students s ON a.student_id = s.id
    INNER JOIN grades g ON s.grade_id = g.id
    WHERE g.id = ?
    GROUP BY s.id
    ORDER BY s.name;
  `;

  db.all(query, [grade_id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

module.exports = router;
