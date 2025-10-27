const express = require('express');
const router = express.Router();
const db = require('../models/db');

// Obtener todos los grados
router.get('/', (req, res) => {
  db.all('SELECT * FROM grades ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Crear un nuevo grado
router.post('/', (req, res) => {
  const { name, level } = req.body;
  if (!name || !level)
    return res.status(400).json({ error: 'Nombre y nivel son requeridos' });

  db.run(
    'INSERT INTO grades (name, level) VALUES (?, ?)',
    [name, level],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, name, level });
    }
  );
});

// Eliminar grado
router.delete('/:id', (req, res) => {
  db.run('DELETE FROM grades WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

module.exports = router;
