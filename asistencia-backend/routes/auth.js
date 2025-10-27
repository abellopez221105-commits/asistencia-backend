// routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../models/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey_local_dev_changeit';

// LOGIN DE USUARIO
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: 'Usuario no encontrado' });

    const ok = bcrypt.compareSync(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Contraseña incorrecta' });

    // Si el usuario es docente, obtener también su grado
    if (user.role === 'docente' && user.teacher_id) {
      db.get(
        `SELECT t.id AS teacher_id, t.name AS teacher_name, g.id AS grade_id, g.name AS grade_name, g.level
         FROM teachers t
         JOIN grades g ON t.grade_id = g.id
         WHERE t.id = ?`,
        [user.teacher_id],
        (err, teacherInfo) => {
          if (err) return res.status(500).json({ error: 'Error al obtener datos del docente' });

          const payload = {
            id: user.id,
            username: user.username,
            role: user.role,
            name: user.name,
            teacher_id: user.teacher_id,
            grade: teacherInfo || null,
          };

          const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
          res.json({ token, user: payload });
        }
      );
    } else {
      // Usuario no docente (director o administrativo)
      const payload = {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
      };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
      res.json({ token, user: payload });
    }
  });
});

module.exports = router;
