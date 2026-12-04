// Starts the app. Run with: npm start
const path = require('node:path');
const { openDatabase } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const db = openDatabase(path.join(__dirname, 'tracker.db'));

// 127.0.0.1 = only your own computer can open the app (there is no login)
createApp(db).listen(PORT, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`Habit tracker running at http://localhost:${PORT}`);
});
