// scripts/eliminar_asistencia.js
const db = require("../models/db");

const gradeId = process.argv[2]; // argumento 1
const date = process.argv[3]; // argumento 2

if (!gradeId || !date) {
  console.log("Uso: node scripts/eliminar_asistencia.js <grade_id> <fecha>");
  process.exit(1);
}

const sqlCheck = `
  SELECT a.id
  FROM attendance a
  JOIN students s ON a.student_id = s.id
  WHERE s.grade_id = ? AND a.date = ?
`;

db.all(sqlCheck, [gradeId, date], (err, rows) => {
  if (err) {
    console.error("Error buscando registros:", err.message);
    process.exit(1);
  }

  if (rows.length === 0) {
    console.log("No se encontraron registros de asistencia para eliminar.");
    process.exit(0);
  }

  const sqlDelete = `
    DELETE FROM attendance
    WHERE student_id IN (SELECT id FROM students WHERE grade_id = ?)
    AND date = ?
  `;

  db.run(sqlDelete, [gradeId, date], function (err2) {
    if (err2) {
      console.error("Error eliminando registros:", err2.message);
      process.exit(1);
    }

    console.log(`${rows.length} registros de asistencia eliminados para el grado ${gradeId} en la fecha ${date}.`);
    process.exit(0);
  });
});
