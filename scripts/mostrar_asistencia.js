// scripts/mostrar_asistencia.js
const db = require("../models/db");

console.log("Mostrando información de grados y asistencia...\n");

// Mostrar los grados registrados
db.all(`SELECT id, level, name FROM grades ORDER BY level, name`, [], (err, grades) => {
  if (err) {
    console.error("Error obteniendo grados:", err.message);
    process.exit(1);
  }

  console.log("LISTA DE GRADOS:\n");
  grades.forEach((g) => {
    console.log(`  ID: ${g.id}  →  ${g.level} - ${g.name}`);
  });

  console.log("\n───────────────────────────────\n");

  // Mostrar resumen de asistencia registrada
  const sql = `
    SELECT 
      a.date,
      g.level,
      g.name AS grade_name,
      COUNT(a.id) AS total_registros
    FROM attendance a
    JOIN students s ON a.student_id = s.id
    JOIN grades g ON s.grade_id = g.id
    GROUP BY a.date, g.id
    ORDER BY a.date DESC, g.level, g.name
  `;

  db.all(sql, [], (err2, rows) => {
    if (err2) {
      console.error("Error obteniendo asistencia:", err2.message);
      process.exit(1);
    }

    if (rows.length === 0) {
      console.log("⚠️ No hay registros de asistencia en la base de datos.");
    } else {
      console.log("ASISTENCIA REGISTRADA:\n");
      rows.forEach((r) => {
        console.log(
          `  Fecha: ${r.date} | ${r.level} - ${r.grade_name} | Registros: ${r.total_registros}`
        );
      });
    }

    console.log("\nConsulta finalizada.");
    process.exit(0);
  });
});
