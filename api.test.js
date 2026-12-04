const { test } = require('node:test');
const assert = require('node:assert');
const { openDatabase } = require('../db');
const { createApp } = require('../app');

async function start(t) {
  const server = createApp(openDatabase(':memory:')).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  return async (url, method = 'GET', body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
  };
}

test('goals: add, complete, delete', async (t) => {
  const api = await start(t);
  const { data } = await api('/api/goals', 'POST', { title: 'Ship it', date: '2026-03-01' });
  await api(`/api/goals/${data.id}`, 'PUT', { done: true });
  let day = (await api('/api/day/2026-03-01')).data;
  assert.deepStrictEqual(day.goals, [{ id: data.id, title: 'Ship it', done: true }]);
  assert.strictEqual((await api('/api/day/2026-03-02')).data.goals.length, 0);
  await api(`/api/goals/${data.id}`, 'DELETE');
  day = (await api('/api/day/2026-03-01')).data;
  assert.strictEqual(day.goals.length, 0);
});

test('habits: streak counts days in a row, across months', async (t) => {
  const api = await start(t);
  const { data } = await api('/api/habits', 'POST', { name: 'Read' });
  for (const date of ['2026-02-27', '2026-02-28', '2026-03-01']) {
    await api(`/api/habits/${data.id}/days/${date}`, 'PUT', { done: true });
  }
  const habit = async (date) => (await api(`/api/day/${date}`)).data.habits[0];
  assert.strictEqual((await habit('2026-03-01')).streak, 3);
  assert.strictEqual((await habit('2026-03-02')).streak, 3); // not ticked yet today
  assert.strictEqual((await habit('2026-03-03')).streak, 0); // missed a day
  await api(`/api/habits/${data.id}/days/2026-02-28`, 'PUT', { done: false });
  assert.strictEqual((await habit('2026-03-01')).streak, 1);
  assert.strictEqual((await api(`/api/habits/${data.id}`, 'DELETE')).status, 200);
});

test('bad input is rejected', async (t) => {
  const api = await start(t);
  assert.strictEqual((await api('/api/goals', 'POST', { title: '  ', date: '2026-03-01' })).status, 400);
  assert.strictEqual((await api('/api/habits', 'POST', {})).status, 400);
  assert.strictEqual((await api('/api/day/2026-02-30')).status, 400);
  assert.strictEqual((await api('/api/habits/99/days/2026-03-01', 'PUT', { done: true })).status, 404);
});
