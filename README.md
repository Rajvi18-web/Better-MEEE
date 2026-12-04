# Daily Goals & Habit Tracker

## What's inside
| Part | Files | What it does |
|---|---|---|
| Frontend | `public/` | The page you see (HTML, CSS, JavaScript) |
| Backend | `server.js`, `app.js` | Receives your actions (Node.js + Express) |
| Database | `db.js` | Saves data in `tracker.db` (SQLite) |

## Run it
1. Install the **LTS** version of Node.js from https://nodejs.org (22.13 or newer).
2. Unzip this folder and open a terminal inside it.
3. `npm install` (first time only)
4. `npm start`
5. Open http://localhost:3000

Stop the app with `Ctrl + C`. Check everything works with `npm test`.

## Your data
It lives in `tracker.db`. Copy that file to back it up; delete it to start fresh.

## Limits
There is no login, and it runs only on your own computer.

## Keep building with Claude Code
Open a terminal in this folder, run `claude`, and ask for one change at a time:

1. `Explain how ticking a habit travels from the page to the database. I'm a beginner.`
2. `Add a way to edit the name of a goal or habit. Keep the code simple and run the tests.`
3. `Add buttons to view previous days.`
4. `Add dark mode using the design tokens in style.css.`

After each change, restart the app, refresh the page and try it yourself.
