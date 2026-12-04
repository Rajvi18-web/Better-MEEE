// FRONTEND: shows the data and sends your actions to the backend.
const $ = (selector) => document.querySelector(selector);

// Today's date on YOUR computer, like "2026-01-31"
function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function api(url, method = 'GET', body) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

// Run an action, then reload the page data. Show a message if something fails.
async function run(action) {
  try {
    $('#error').hidden = true;
    if (action) await action();
    await load();
  } catch (error) {
    $('#error').textContent = `Something went wrong: ${error.message}. Is the server running?`;
    $('#error').hidden = false;
  }
}

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// One row in a list: checkbox, text, extra content, delete button
function row({ text, done, extra = [], onToggle, onDelete }) {
  const checkbox = element('input', { type: 'checkbox', checked: done });
  checkbox.addEventListener('change', () => run(() => onToggle(checkbox.checked)));

  const remove = element('button', { type: 'button', className: 'delete', textContent: 'Delete' });
  remove.setAttribute('aria-label', `Delete ${text}`);
  remove.addEventListener('click', () => {
    if (confirm(`Delete "${text}"?`)) run(onDelete);
  });

  const words = element('span', {}, element('span', { className: 'name', textContent: text }));
  const label = element('label', {}, checkbox, words);
  const item = element('li', { className: done ? 'done' : '' }, label, ...extra, remove);
  return { item, words };
}

async function load() {
  const date = today();
  const { goals, habits } = await api(`/api/day/${date}`);

  $('#date').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  const all = [...goals, ...habits];
  const done = all.filter((x) => x.done).length;
  $('#progress').value = all.length ? done / all.length : 0;
  $('#summary').textContent = all.length ? `${done} of ${all.length} done` : 'Add your first goal or habit below.';

  const goalRows = goals.map((g) => row({
    text: g.title,
    done: g.done,
    onToggle: (value) => api(`/api/goals/${g.id}`, 'PUT', { done: value }),
    onDelete: () => api(`/api/goals/${g.id}`, 'DELETE'),
  }).item);
  $('#goals').replaceChildren(...(goalRows.length ? goalRows : [element('li', { className: 'empty', textContent: 'No goals for today yet.' })]));

  const habitRows = habits.map((h) => {
    const week = element('span', { className: 'week' },
      ...h.week.map((d) => element('span', { className: d.done ? 'dot on' : 'dot', title: d.date })));
    week.setAttribute('role', 'img');
    week.setAttribute('aria-label', `Done ${h.week.filter((d) => d.done).length} of the last 7 days`);

    const { item, words } = row({
      text: h.name,
      done: h.done,
      extra: [week],
      onToggle: (value) => api(`/api/habits/${h.id}/days/${date}`, 'PUT', { done: value }),
      onDelete: () => api(`/api/habits/${h.id}`, 'DELETE'),
    });
    words.append(element('span', { className: 'meta', textContent: `Streak: ${h.streak} ${h.streak === 1 ? 'day' : 'days'}` }));
    return item;
  });
  $('#habits').replaceChildren(...(habitRows.length ? habitRows : [element('li', { className: 'empty', textContent: 'No habits yet.' })]));
}

function handleForm(formId, inputId, send) {
  $(formId).addEventListener('submit', (event) => {
    event.preventDefault();
    const text = $(inputId).value.trim();
    if (!text) return;
    run(async () => {
      await send(text);
      $(inputId).value = '';
    });
  });
}

handleForm('#goal-form', '#goal-input', (title) => api('/api/goals', 'POST', { title, date: today() }));
handleForm('#habit-form', '#habit-input', (name) => api('/api/habits', 'POST', { name }));

// Refresh when you come back to the tab, so a new day shows up
document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
run();
