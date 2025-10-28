const express = require("express");
const router = express.Router();
const db = require("../models/db");
const { verifyToken } = require("../middleware/auth");


// GUARDAR ASISTENCIA (docente o director)
router.post("/", verifyToken, (req, res) => {
  const records = req.body;
  const user = req.user;

  if (!Array.isArray(records) || records.length === 0) {
    return res
      .status(400)
      .json({ message: "No hay registros válidos para guardar." });
  }

  const today = new Date().toISOString().split("T")[0];
  const validStatus = ["presente", "tarde", "falta"];

  // Si el usuario es docente, obtener su teacher_id
  if (user.role === "docente") {
    db.get(`SELECT id FROM teachers WHERE user_id = ?`, [user.id], (err, teacher) => {
      if (err || !teacher) {
        console.error("No se encontró docente vinculado:", err?.message);
        return res
          .status(400)
          .json({ message: "No se encontró docente vinculado al usuario." });
      }
      guardarAsistencia(records, teacher.id, today, res);
    });
  } else {
    // Si el usuario es director o administrador
    console.log(`Registro de asistencia por ${user.role}`);
    guardarAsistencia(records, null, today, res);
  }
});


// Función auxiliar para guardar o actualizar asistencia
function guardarAsistencia(records, teacherId, today, res) {
  let success = 0;
  let errors = [];

  records.forEach((r) => {
    const status = ["presente", "tarde", "falta"].includes(r.status)
      ? r.status
      : "presente";

    db.run(
      `INSERT INTO attendance (student_id, date, status, obs, teacher_id)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(student_id, date) DO UPDATE SET
         status = excluded.status,
         obs = excluded.obs,
         teacher_id = excluded.teacher_id`,
      [r.student_id, r.date || today, status, r.obs || "", teacherId],
      (err2) => {
        if (err2) {
          console.error("Error insertando registro:", err2.message);
          errors.push(err2.message);
        } else {
          success++;
        }
      }
    );
  });

  setTimeout(() => {
    if (errors.length > 0) {
      res.status(500).json({ message: "Algunos registros fallaron.", errors });
    } else {
      console.log(`${success} registros guardados para ${today}`);
      res.json({ message: "Asistencia guardada o actualizada correctamente." });
    }
  }, 400);
}


// Obtener resumen de asistencia por grado
router.get("/grade/:grade_id", (req, res) => {
  const { grade_id } = req.params;

  const sql = `
    SELECT 
      s.id AS student_id,
      s.name AS student_name,
      g.name AS grade_name,
      g.level,
      COALESCE(a.date, '') AS date,
      COALESCE(a.status, '') AS status,
      COALESCE(a.obs, '') AS obs,
      COALESCE(t.name, '') AS teacher_name
    FROM students s
    JOIN grades g ON s.grade_id = g.id
    LEFT JOIN attendance a ON a.student_id = s.id 
      AND a.date = (SELECT MAX(a2.date) FROM attendance a2 WHERE a2.student_id = s.id)
    LEFT JOIN teachers t ON a.teacher_id = t.id
    WHERE g.id = ?
    ORDER BY s.name ASC
  `;

  db.all(sql, [grade_id], (err, rows) => {
    if (err) {
      console.error("Error obteniendo asistencia:", err.message);
      return res.status(500).json({ message: "Error al obtener asistencia." });
    }
    res.json(rows);
  });
});


// Reporte por estudiante individual (diario, semanal, mensual)
router.get("/student/:student_id", (req, res) => {
  const { student_id } = req.params;
  const { range } = req.query; // diario, semanal, mensual

  const today = new Date();
  let dateFilter = "";

  if (range === "diario") {
    const todayStr = today.toISOString().split("T")[0];
    dateFilter = `AND a.date = '${todayStr}'`;
  } else if (range === "semanal") {
    const start = new Date(today);
    start.setDate(today.getDate() - 7);
    const startStr = start.toISOString().split("T")[0];
    dateFilter = `AND a.date BETWEEN '${startStr}' AND '${today
      .toISOString()
      .split("T")[0]}'`;
  } else if (range === "mensual") {
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();
    dateFilter = `AND strftime('%m', a.date) = '${month}' AND strftime('%Y', a.date) = '${year}'`;
  }

  const sql = `
    SELECT 
      a.date,
      s.name AS student_name,
      g.name AS grade_name,
      g.level,
      a.status,
      a.obs,
      t.name AS teacher_name
    FROM attendance a
    JOIN students s ON a.student_id = s.id
    JOIN grades g ON s.grade_id = g.id
    LEFT JOIN teachers t ON a.teacher_id = t.id
    WHERE s.id = ?
    ${dateFilter}
    ORDER BY a.date DESC
  `;

  db.all(sql, [student_id], (err, rows) => {
    if (err) {
      console.error("Error obteniendo asistencia del estudiante:", err.message);
      return res
        .status(500)
        .json({ message: "Error al obtener asistencia del estudiante." });
    }
    res.json(rows);
  });
});


// Listar todos los grados (para combobox)
router.get("/grades/all", (req, res) => {
  db.all(
    `SELECT id, name, level FROM grades ORDER BY level, name`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ message: err.message });
      res.json(rows);
    }
  );
});


// Obtener toda la asistencia (administrador o director)
router.get("/all", (req, res) => {
  const sql = `
    SELECT 
      a.date,
      s.name AS student_name,
      g.name AS grade_name,
      g.level,
      a.status,
      a.obs,
      t.name AS teacher_name
    FROM attendance a
    JOIN students s ON a.student_id = s.id
    JOIN grades g ON s.grade_id = g.id
    LEFT JOIN teachers t ON a.teacher_id = t.id
    ORDER BY a.date DESC, g.level, g.name, s.name
  `;

  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error("Error obteniendo asistencia general:", err.message);
      return res
        .status(500)
        .json({ message: "Error al obtener asistencia." });
    }
    res.json(rows);
  });
});

module.exports = router;
