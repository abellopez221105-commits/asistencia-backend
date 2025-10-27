const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./asistencia.db");

db.serialize(() => {
  console.log("Verificando si 'teachers' tiene la columna user_id...");

  db.all("PRAGMA table_info(teachers)", (err, rows) => {
    if (err) return console.error("Error verificando:", err.message);

    const hasUserId = rows.some((r) => r.name === "user_id");

    if (!hasUserId) {
      db.run("ALTER TABLE teachers ADD COLUMN user_id INTEGER", (err2) => {
        if (err2) return console.error("Error agregando columna:", err2.message);
        console.log("Columna 'user_id' agregada correctamente a la tabla teachers.");
      });
    } else {
      console.log("La tabla teachers ya tiene la columna user_id.");
    }
  });
});
