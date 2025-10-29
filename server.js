// ====== server.js ======
require('dotenv').config();

const express = require('express');
const path = require('path');

// models/index.js harus export { initDB, Course }
const { initDB, Course } = require('./models');

// routes/*.js harus export router
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

const app = express();

console.log('[BOOT] server.js loaded');

// biar request body JSON kebaca (POST /register, /login, dll)
app.use(express.json());

// serve static file upload
app.use('/upload', express.static(path.join(__dirname, 'upload')));

// pasang routes
app.use(authRoutes);
app.use(courseRoutes);
app.use(uploadRoutes);

// seed data awal ke tabel Course (biar GET /courses gak kosong)
async function seedCourses() {
  const count = await Course.count();
  if (count === 0) {
    await Course.bulkCreate([
      {
        title: 'Node.js for Beginners',
        category: 'backend',
        description: 'Belajar dasar Node.js dan Express',
        price: 0,
      },
      {
        title: 'Advanced API Design',
        category: 'backend',
        description: 'Membangun REST API production-grade',
        price: 150000,
      },
      {
        title: 'React Fundamentals',
        category: 'frontend',
        description: 'Komponen, state, props, hooks',
        price: 100000,
      },
    ]);

    console.log('[BOOT] Seeded sample courses');
  } else {
    console.log(`[BOOT] Course table already has ${count} rows`);
  }
}

const PORT = 3000;

// jalankan bootstrap: sync DB -> seed dummy -> listen server
initDB()
  .then(seedCourses)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[READY] API running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[FATAL] Failed to init DB:', err);
  });
