const express = require('express');
const app = express();
const cors = require('cors');
const bodyParser = require('body-parser');

const authRoutes = require('./routes/auth');
const studentsRoutes = require('./routes/students');
const attendanceRoutes = require('./routes/attendance');
const syncRoutes = require('./routes/sync');
const reportsRoutes = require('./routes/reports');
const gradesRoutes = require('./routes/grades');
const usersRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');
const teacherRoutes = require('./routes/teacher');

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/grades', gradesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/teacher', teacherRoutes);


const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Asistencia API corriendo en http://localhost:${PORT}`);
});
