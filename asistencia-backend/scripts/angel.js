const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./asistencia.db");

// Función para normalizar nombres (sin tildes y en mayúsculas)
const normalizar = (str) =>
  str
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

console.log("🔄 Vinculando automáticamente docentes con usuarios (insensible a tildes)...");

db.all("SELECT id, username, name FROM users WHERE role = 'docente'", (err, users) => {
  if (err) return console.error("❌ Error leyendo usuarios:", err.message);

  db.all("SELECT id, name FROM teachers", (err2, teachers) => {
    if (err2) return console.error("❌ Error leyendo docentes:", err2.message);

    let count = 0;

    users.forEach((user) => {
      const uName = normalizar(user.name);
      const uUser = normalizar(user.username.split(".")[0]); // ej: Angel de Angel.Eusebio

      // Buscar coincidencia exacta o parcial entre nombres normalizados
      const match = teachers.find((t) => {
        const tName = normalizar(t.name);
        return tName.includes(uName.split(" ")[0]) || tName.includes(uUser);
      });

      if (match) {
        db.run(
          `UPDATE teachers SET user_id = ? WHERE id = ?`,
          [user.id, match.id],
          (err3) => {
            if (err3) console.error("❌ Error actualizando:", err3.message);
            else console.log(`✅ Vinculado: ${user.username} → ${match.name}`);
          }
        );
        count++;
      } else {
        console.warn(`⚠️ No se encontró coincidencia para usuario "${user.username}" (${user.name})`);
      }
    });

    setTimeout(() => {
      console.log(`\n📦 Proceso completado. ${count} docentes vinculados correctamente.`);
      db.close();
    }, 1000);
  });
});
