const express = require("express");
const router = express.Router();
const db = require("../models/db");
const bcrypt = require("bcryptjs");

// Obtener todos los usuarios
router.get("/", (req, res) => {
  db.all(
    "SELECT id, name, username, role FROM users ORDER BY id DESC",
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Registrar nuevo usuario (Docente o Administrativo)
router.post("/", async (req, res) => {
  const { name, username, password, role } = req.body;
  if (!name || !username || !password || !role)
    return res.status(400).json({ error: "Todos los campos son requeridos" });

  const hashed = await bcrypt.hash(password, 8);

  db.run(
    "INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)",
    [name, username, hashed, role],
    function (err) {
      if (err) {
        if (err.message.includes("UNIQUE"))
          return res.status(400).json({ error: "Usuario ya existe" });
        return res.status(500).json({ error: err.message });
      }

      const userId = this.lastID;

      // Si es docente, intentamos vincularlo con la tabla 'teachers'
      if (role === "docente") {
        db.get(
          `SELECT id, name FROM teachers WHERE LOWER(name) LIKE LOWER(?)`,
          [`%${name.split(" ")[0]}%`],
          (err, teacher) => {
            if (err) {
              console.error("Error buscando docente:", err.message);
              return res.json({
                id: userId,
                name,
                username,
                role,
                warning: "Usuario creado, pero error al buscar docente.",
              });
            }

            if (teacher) {
              // Vincular (si deseas, puedes agregar un campo teacher_id en users)
              console.log(`Docente vinculado: ${teacher.name}`);
              res.json({
                id: userId,
                name,
                username,
                role,
                teacher_id: teacher.id,
                message: "Usuario y docente vinculados correctamente.",
              });
            } else {
              res.json({
                id: userId,
                name,
                username,
                role,
                warning:
                  "Usuario docente creado, pero no se encontró docente con ese nombre.",
              });
            }
          }
        );
      } else {
        res.json({ id: userId, name, username, role });
      }
    }
  );
});

// Eliminar usuario
router.delete("/:id", (req, res) => {
  db.run("DELETE FROM users WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

module.exports = router;
