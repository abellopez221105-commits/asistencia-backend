// routes/students.js
const express = require('express');
const router = express.Router();
const db = require('../models/db');

// Obtener todos los estudiantes (con su grado y nivel)
router.get('/', (req, res) => {
  const query = `
    SELECT students.*, grades.name AS grade, grades.level AS level
    FROM students
    LEFT JOIN grades ON students.grade_id = grades.id
  `;
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Registrar estudiante
router.post('/', (req, res) => {
  const { name, dni, sex, grade_id } = req.body;
  if (!name || !dni || !sex || !grade_id)
    return res.status(400).json({ error: 'Faltan campos obligatorios' });

  const sql = `
    INSERT INTO students (name, dni, sex, grade_id)
    VALUES (?, ?, ?, ?, ?)
  `;
  db.run(sql, [name, dni, sex, grade_id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Estudiante registrado correctamente' });
  });
});

// Eliminar estudiante
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM students WHERE id = ?', [id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Estudiante eliminado correctamente' });
  });
});

module.exports = router;
