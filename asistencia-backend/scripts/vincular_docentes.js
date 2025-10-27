// scripts/vincular_docentes.js
const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./asistencia.db");

// 🔤 función para eliminar tildes y convertir a mayúsculas
const normalizar = (str) =>
  str
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

console.log("🔗 Vinculando docentes con sus usuarios (sin importar tildes ni mayúsculas)...");

db.serialize(() => {
  db.all("SELECT id, username, name FROM users WHERE role = 'docente'", (err, users) => {
    if (err) return console.error("❌ Error cargando usuarios:", err.message);

    db.all("SELECT id, name FROM teachers", (err2, teachers) => {
      if (err2) return console.error("❌ Error cargando docentes:", err2.message);

      let count = 0;

      users.forEach((u) => {
        const userNorm = normalizar(u.name);
        const userUserNorm = normalizar(u.username);

        const match = teachers.find((t) => {
          const teacherNorm = normalizar(t.name);
          // Coincide si incluye nombre o username (parte antes del punto)
          return (
            teacherNorm.includes(userNorm.split(" ")[0]) ||
            teacherNorm.includes(userUserNorm.split(".")[0])
          );
        });

        if (match) {
          db.run(
            `UPDATE teachers SET user_id = ? WHERE id = ?`,
            [u.id, match.id],
            function (err3) {
              if (err3) {
                console.error(`❌ Error vinculando ${u.username}:`, err3.message);
              } else {
                console.log(`✅ Vinculado: ${u.username} → ${match.name}`);
              }
            }
          );
          count++;
        } else {
          console.warn(`⚠️ No se encontró coincidencia para usuario "${u.username}" (${u.name})`);
        }
      });

      // Espera un poco antes de cerrar conexión
      setTimeout(() => {
        console.log(`\n📊 Proceso completado. ${count} docentes vinculados correctamente.`);
        db.close(() => console.log("📦 Conexión cerrada correctamente."));
      }, 500);
    });
  });
});
