// routes/teacher.js
const express = require("express");
const router = express.Router();
const db = require("../models/db");
const { verifyToken } = require("../middleware/auth");

// Función para normalizar texto (quita tildes y pasa a mayúsculas)
const normalize = (str) =>
  str
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

// Obtener datos del docente logueado
router.get("/me", verifyToken, (req, res) => {
  const user = req.user;

  if (!user || user.role !== "docente") {
    return res.status(403).json({ message: "Solo los docentes pueden acceder." });
  }

  // Buscar docente vinculado por user_id
  const sql = `
    SELECT 
      t.id AS teacher_id, 
      t.name AS teacher_name, 
      g.id AS grade_id, 
      g.name AS grade_name, 
      g.level
    FROM teachers t
    JOIN grades g ON t.grade_id = g.id
    WHERE t.user_id = ?
    LIMIT 1
  `;

  db.get(sql, [user.id], (err, teacher) => {
    if (err) {
      console.error("Error obteniendo docente:", err.message);
      return res.status(500).json({ message: "Error al obtener datos del docente." });
    }

    // Si no está vinculado, buscar por nombre insensible a tildes
    if (!teacher) {
      console.warn(`No se encontró docente vinculado al usuario "${user.username}" (${user.name}). Intentando buscar por nombre...`);

      const nombreNormalizado = normalize(user.name);

      const fallbackSQL = `
        SELECT 
          t.id AS teacher_id, 
          t.name AS teacher_name, 
          g.id AS grade_id, 
          g.name AS grade_name, 
          g.level
        FROM teachers t
        JOIN grades g ON t.grade_id = g.id
        WHERE REPLACE(REPLACE(REPLACE(REPLACE(UPPER(t.name),'Á','A'),'É','E'),'Í','I'),'Ó','O') LIKE ?
        LIMIT 1
      `;

      db.get(fallbackSQL, [`%${nombreNormalizado.split(" ")[0]}%`], (err2, fallback) => {
        if (err2) {
          console.error("Error buscando por nombre:", err2.message);
          return res.status(500).json({ message: "Error al buscar docente por nombre." });
        }

        if (!fallback) {
          console.warn(`No se encontró docente vinculado al usuario "${user.username}" (${user.name})`);
          return res.status(404).json({ message: "No se encontró información del docente." });
        }

        console.log(`Docente encontrado por nombre: ${fallback.teacher_name}`);

        // Vincular automáticamente el docente con el usuario encontrado
        db.run(
          `UPDATE teachers SET user_id = ? WHERE id = ?`,
          [user.id, fallback.teacher_id],
          (updateErr) => {
            if (updateErr) {
              console.error("Error al vincular automáticamente el docente:", updateErr.message);
            } else {
              console.log(`Vinculado automáticamente: "${fallback.teacher_name}" → usuario "${user.username}"`);
            }

            obtenerEstudiantesYResponder(res, fallback);
          }
        );
      });
    } else {
      // Si ya está vinculado, devolver normalmente
      obtenerEstudiantesYResponder(res, teacher);
    }
  });
});

// Función auxiliar para devolver estudiantes del grado
function obtenerEstudiantesYResponder(res, docente) {
  db.all(
    `SELECT id, name, dni, sex FROM students WHERE grade_id = ? ORDER BY name ASC`,
    [docente.grade_id],
    (err, students) => {
      if (err) {
        console.error("Error obteniendo estudiantes:", err.message);
        return res.status(500).json({ message: "Error al obtener estudiantes." });
      }

      res.json({
        teacher: {
          id: docente.teacher_id,
          name: docente.teacher_name,
          grade_id: docente.grade_id,  
          grade: docente.grade_name,
          level: docente.level,
        },
        students,
      });
    }
  );
}

module.exports = router;
