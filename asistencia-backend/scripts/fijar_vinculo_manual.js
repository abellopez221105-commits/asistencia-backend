const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./asistencia.db");

// Configura aquí el usuario y el docente exactos
const USERNAME = "Angel.Eusebio";
const DOCENTE_NOMBRE = "ÁNGEL EUSEBIO PILCO ESCOBEDO";

console.log(`🔍 Buscando usuario "${USERNAME}"...`);

db.get(`SELECT id, username, name FROM users WHERE username = ?`, [USERNAME], (err, user) => {
  if (err) {
    console.error("❌ Error buscando usuario:", err.message);
    return db.close();
  }
  if (!user) {
    console.log(`⚠️ No se encontró usuario con username "${USERNAME}".`);
    return db.close();
  }

  console.log(`✅ Usuario encontrado: ${user.username} (${user.name})`);

  console.log(`\n🔍 Buscando docente "${DOCENTE_NOMBRE}"...`);
  db.get(
    `SELECT id, name, user_id FROM teachers WHERE UPPER(name) LIKE ?`,
    [`%${DOCENTE_NOMBRE.toUpperCase()}%`],
    (err2, teacher) => {
      if (err2) {
        console.error("❌ Error buscando docente:", err2.message);
        return db.close();
      }
      if (!teacher) {
        console.log(`⚠️ No se encontró docente con nombre similar a "${DOCENTE_NOMBRE}".`);
        return db.close();
      }

      console.log(`✅ Docente encontrado: ${teacher.name}`);
      console.log(`   ID actual de usuario vinculado: ${teacher.user_id || "ninguno"}`);

      // 🔗 Vincular manualmente
      db.run(
        `UPDATE teachers SET user_id = ? WHERE id = ?`,
        [user.id, teacher.id],
        function (err3) {
          if (err3) {
            console.error("❌ Error actualizando docente:", err3.message);
          } else {
            console.log(
              `\n✅ Vinculación completada: "${teacher.name}" → usuario "${user.username}" (ID ${user.id})`
            );
          }

          db.close(() => console.log("📦 Conexión cerrada correctamente."));
        }
      );
    }
  );
});
