const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./asistencia.db");

db.serialize(() => {
  console.log("Iniciando base de datos de asistencia...");

  // Tabla de usuarios
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    name TEXT,
    role TEXT
  )`);

  // Tabla de grados
  db.run(`CREATE TABLE IF NOT EXISTS grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    level TEXT NOT NULL
  )`);

  // Tabla de docentes (vinculada con grado y usuario)
  db.run(`CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    grade_id INTEGER,
    user_id INTEGER,
    FOREIGN KEY(grade_id) REFERENCES grades(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);

  // Tabla de estudiantes
  db.run(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    dni TEXT,
    sex TEXT CHECK(sex IN ('M','F')),
    grade_id INTEGER,
    FOREIGN KEY(grade_id) REFERENCES grades(id)
  )`);

 // Tabla de asistencia (con restricción única por estudiante y fecha)
  db.run(`CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER,
  date TEXT NOT NULL,
  status TEXT CHECK(status IN ('presente','tarde','falta')) NOT NULL,
  obs TEXT,
  teacher_id INTEGER,
  FOREIGN KEY(student_id) REFERENCES students(id),
  FOREIGN KEY(teacher_id) REFERENCES teachers(id),
  UNIQUE(student_id, date)
  )`);
});

db.all("PRAGMA table_info(attendance)", (err, rows) => {
  console.log("Estructura actual de la tabla attendance:");
  console.table(rows);
});

module.exports = db;
