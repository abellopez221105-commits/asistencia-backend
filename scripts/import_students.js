const xlsx = require("xlsx");
const db = require("../models/db");

console.log("Iniciando base de datos de asistencia...");

// Cargar archivo Excel
const workbook = xlsx.readFile("./estudiantes.xlsx");

// Función para limpiar texto y normalizar (SOLO eliminar tildes, mantener vocales)
const normalize = (text) =>
  typeof text === "string"
    ? text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Elimina marcas diacríticas pero NO vocales
        .trim()
    : "";

// Lista de grados válidos (exactamente los que tienes en tu base de datos)
const allowedGrades = [
  // Primaria
  "1° Fortaleza", 
  "1° Libertad",      
  "1° Alegría",
  "2° Lealtad",
  "2° Fe",
  "2° Fortaleza",
  "3° Sabiduría",
  "3° Bondad",
  "4° Igualdad",
  "4° Obediencia",
  "4° Caridad",
  "5° Paciencia",
  "5° Confianza",
  "6° Humildad",
  "6° Generosidad",
  // Secundaria
  "1° Paz",
  "1° Esperanza",
  "1° Gratitud",
  "2° Integridad",
  "2° Amor",
  "2° Respeto",
  "3° Felicidad",
  "3° Justicia",
  "4° Solidaridad"
];

// Limpiar tabla de estudiantes antes de importar
db.run("DELETE FROM students", (err) => {
  if (err) console.error("Error al limpiar estudiantes:", err.message);
  else console.log("Todos los estudiantes anteriores fueron eliminados.");
});

// Recorrer hojas del Excel
workbook.SheetNames.forEach((sheetName) => {
  const sheet = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], {
    header: 1,
    defval: "",
  });

  if (sheet.length < 2) return;

  // El nombre del grado está en la segunda fila
  let gradeNameRaw = sheet[1][0] || "";
  let gradeName = normalize(
    gradeNameRaw
      .replace(/GRADO/gi, "")
      .replace(/SECUNDARIA/gi, "")
      .replace(/[-–]/g, "")
      .replace(/[""''""]/g, "")
      .replace(/\s+/g, " ")
  );

  if (!gradeName) {
    console.warn(`No se detectó nombre de grado en hoja: ${sheetName}`);
    return;
  }

  // Buscar coincidencia exacta en la lista permitida
  const gradeMatch = allowedGrades.find(
    (g) => normalize(g).toLowerCase() === gradeName.toLowerCase()
  );

  if (!gradeMatch) {
    console.warn(`Grado no encontrado en la lista permitida: ${gradeName} (Buscando: ${normalize("Libertad")})`);
    return;
  }

  console.log(`\nImportando estudiantes para el grado: ${gradeMatch}`);

  // Buscar el grado real en la base de datos
  db.get(
    `SELECT id FROM grades WHERE name LIKE ?`,
    [`%${gradeMatch}%`],
    (err, gradeRow) => {
      if (err) {
        console.error("Error buscando grado:", err.message);
        return;
      }
      if (!gradeRow) {
        console.warn(`Grado no encontrado en la base de datos: ${gradeMatch}`);
        return;
      }

      const grade_id = gradeRow.id;
      console.log(`Grado encontrado (ID: ${grade_id})`);

      // Filtrar filas con estudiantes
      const studentRows = sheet.slice(3).filter((r) => r && r.length > 0);
      let inserted = 0;

      studentRows.forEach((row) => {
        // Detectar si las columnas están invertidas (DNI y Nombre)
        let name = "";
        let dni = "";

        if (!isNaN(row[1])) {
          // Formato: [N°, DNI, Nombres, Sexo]
          dni = row[1];
          name = row[2];
        } else {
          // Formato: [N°, Nombres, DNI, Sexo]
          name = row[1];
          dni = row[2];
        }

        const sexRaw = row[3];

        if (!name || typeof name !== "string") return;

        const sex =
          typeof sexRaw === "string"
            ? sexRaw.trim().toUpperCase().startsWith("M")
              ? "M"
              : sexRaw.trim().toUpperCase().startsWith("F")
              ? "F"
              : null
            : null;

        if (!sex) {
          console.warn(`Sexo no válido para ${name} (${sexRaw})`);
          return;
        }

        db.run(
          `INSERT INTO students (name, dni, sex, grade_id) VALUES (?, ?, ?, ?)`,
          [name.trim(), dni ? dni.toString().trim() : "", sex, grade_id],
          (err) => {
            if (err)
              console.warn(`Error insertando "${name}": ${err.message}`);
            else inserted++;
          }
        );
      });

      console.log(`${inserted} estudiantes importados para ${gradeMatch}`);
    }
  );
});

console.log("\nProceso de importación completado.\n");