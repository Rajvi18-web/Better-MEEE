// BACKEND: the API the web page talks to.
const express = require('express');
const path = require('node:path');

// Dates are text like "2026-01-31"
function isDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(text + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(text);
}

function addDays(date, amount) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}

// Days in a row. If today isn't ticked yet, the streak is still alive from yesterday.
function streak(doneDates, today) {
  let day = doneDates.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (doneDates.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

function cleanText(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length > 0 && text.length <= 100 ? text : null;
}

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  const badRequest = (res, message) => res.status(400).json({ error: message });
  const notFound = (res) => res.status(404).json({ error: 'Not found' });

  // Everything needed to draw the page for one day
  app.get('/api/day/:date', (req, res) => {
    const { date } = req.params;
    if (!isDate(date)) return badRequest(res, 'Invalid date');

    const goals = db.prepare('SELECT id, title, done FROM goals WHERE date = ? ORDER BY id')
      .all(date)
      .map((g) => ({ id: g.id, title: g.title, done: g.done === 1 }));

    const logsFor = db.prepare('SELECT date FROM habit_logs WHERE habit_id = ?');
    const habits = db.prepare('SELECT id, name FROM habits ORDER BY id').all().map((h) => {
      const done = new Set(logsFor.all(h.id).map((row) => row.date));
      const week = [];
      for (let i = 6; i >= 0; i--) {
        const day = addDays(date, -i);
        week.push({ date: day, done: done.has(day) });
      }
      return { id: h.id, name: h.name, done: done.has(date), streak: streak(done, date), week };
    });

    res.json({ goals, habits });
  });

  app.post('/api/goals', (req, res) => {
    const title = cleanText(req.body?.title);
    const date = req.body?.date;
    if (!title || !isDate(date)) return badRequest(res, 'A title (1-100 characters) and a date are required');
    const result = db.prepare('INSERT INTO goals (title, date) VALUES (?, ?)').run(title, date);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  app.put('/api/goals/:id', (req, res) => {
    if (typeof req.body?.done !== 'boolean') return badRequest(res, 'done must be true or false');
    const result = db.prepare('UPDATE goals SET done = ? WHERE id = ?')
      .run(req.body.done ? 1 : 0, req.params.id);
    if (!result.changes) return notFound(res);
    res.json({ ok: true });
  });

  app.delete('/api/goals/:id', (req, res) => {
    const result = db.prepare('DELETE FROM goals WHERE id = ?').run(req.params.id);
    if (!result.changes) return notFound(res);
    res.json({ ok: true });
  });

  app.post('/api/habits', (req, res) => {
    const name = cleanText(req.body?.name);
    if (!name) return badRequest(res, 'A name (1-100 characters) is required');
    const result = db.prepare('INSERT INTO habits (name) VALUES (?)').run(name);
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  });

  // Tick or untick a habit for one day
  app.put('/api/habits/:id/days/:date', (req, res) => {
    const { id, date } = req.params;
    if (!isDate(date) || typeof req.body?.done !== 'boolean') return badRequest(res, 'Invalid date or done value');
    if (!db.prepare('SELECT 1 FROM habits WHERE id = ?').get(id)) return notFound(res);
    const sql = req.body.done
      ? 'INSERT OR IGNORE INTO habit_logs (habit_id, date) VALUES (?, ?)'
      : 'DELETE FROM habit_logs WHERE habit_id = ? AND date = ?';
    db.prepare(sql).run(id, date);
    res.json({ ok: true });
  });

  app.delete('/api/habits/:id', (req, res) => {
    const result = db.prepare('DELETE FROM habits WHERE id = ?').run(req.params.id);
    if (!result.changes) return notFound(res);
    res.json({ ok: true });
  });

  return app;
}

module.exports = { createApp };
