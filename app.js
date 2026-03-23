const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { getDb } = require('./db/database');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Wait for DB to be ready before starting
getDb().then(() => {
  app.use('/api', require('./routes/api'));

  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  app.listen(PORT, () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════════╗');
    console.log('  ║   MediCore HMS  —  Server Started        ║');
    console.log(`  ║   Open:  http://localhost:${PORT}              ║`);
    console.log('  ╚══════════════════════════════════════════╝');
    console.log('');
  });
}).catch(err => {
  console.error('Failed to start:', err);
});
