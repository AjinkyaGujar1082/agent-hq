# Install Prompt — paste this into Claude Code on your PC

Open **Claude Code** on your own computer (any empty folder). Copy the entire
block below — from `=== START ===` to `=== END ===` — and paste it as a single
message. Claude Code will install the CRM end-to-end and tell you when it's
done.

---

```
=== START ===

Please install the SecureCRM application on this computer for me. I'm a
non-technical user — do everything for me, ask me only when you absolutely
need a yes/no decision, and tell me clearly when it's ready to use.

Steps to follow exactly, in order:

1. Verify prerequisites:
   - Run `git --version` and `node --version`. Node must be ≥ 18.
   - If git is missing, tell me to install it from https://git-scm.com/downloads
     and STOP.
   - If node is missing or < 18, tell me to install Node.js LTS from
     https://nodejs.org and STOP. Do not try to install it for me.

2. Pick an install location:
   - On Windows: `C:\SecureCRM`
   - On Mac/Linux: `~/SecureCRM`
   - If the folder already exists and contains files, tell me and ask if I
     want to (a) reuse it, (b) move it aside as `SecureCRM-old`, or (c) abort.
     Do not silently overwrite my data.

3. Clone and check out the working branch:
   - `git clone https://github.com/AjinkyaGujar1082/agent-hq.git <install-dir>`
   - `cd <install-dir>`
   - `git checkout claude/build-crm-system-PZEoK`

4. Install dependencies and prepare the database:
   - `npm install`
   - `npm run seed` — this creates the SQLite DB and seeds 2 user accounts
     plus 12 sample CCTV products.

5. Build the production version of the SPA:
   - `npm run build`
   - Confirm the `dist/` folder was created.

6. Smoke-test that the app boots:
   - Start the server in the background: `npm start`
   - Wait up to 10 seconds for it to listen on port 4000.
   - Hit `http://localhost:4000/api/health` — expect `{"ok": true}`.
   - Hit `http://localhost:4000/` — expect HTML containing `SecureCRM`.
   - Confirm login works by POSTing `{email:"owner@securecrm.local",
     password:"owner123"}` to `/api/auth/login` and getting a `token` back.
   - Stop the background server cleanly.

7. Make it easy for me to start every day:
   - Windows: create `start-crm.bat` in the install folder containing:
       @echo off
       cd /d <install-dir>
       start "" http://localhost:4000
       npm start
     Tell me to optionally drag a SHORTCUT of this file into
     `shell:startup` if I want it to auto-start with Windows.
   - Mac/Linux: create `start-crm.sh` (chmod +x) that does the equivalent.

8. Read CLAUDE.md from the repo root and follow its conventions for any
   issues you encounter.

9. When everything works, print a short summary that includes:
   - The install folder path
   - The URL to open: http://localhost:4000
   - Login credentials:
       owner@securecrm.local / owner123
       coowner@securecrm.local / coowner123
   - How to start the CRM next time (double-click start-crm.bat or run npm start)
   - How to stop it (close the terminal window, or press Ctrl+C)

If anything fails:
- DO NOT improvise an alternative architecture. The CRM is React + Express +
  SQLite. Do not propose Postgres, Docker, Netlify, or cloud services.
- If a port is in use, change `PORT` in `.env` to 5001 and use that.
- If a dependency fails to install, retry once. If it still fails, paste the
  full error to me and stop.
- If the database is locked or corrupted, the safe reset is:
  delete `data/crm.db` then re-run `npm run seed`.

Begin now.

=== END ===
```

---

## How to use this prompt

### Step 1 — Open Claude Code on your PC
- If you don't have it, install from https://claude.com/download (it's free
  for hobbyists; works on Windows / Mac / Linux).
- After install, open a terminal in any folder and type `claude`.

### Step 2 — Paste the prompt
- Copy from `=== START ===` to `=== END ===` (including those markers — they
  help Claude know where the instructions begin and end).
- Paste it as your first message in Claude Code.

### Step 3 — Approve any permission prompts
- Claude Code will ask permission to run `git`, `npm`, etc. — say yes.
- It will tell you exactly when each step finishes.

### Step 4 — Open the CRM
- When Claude Code says "ready", it will give you the URL. Open it in your
  browser. Login with `owner@securecrm.local` / `owner123`.

### If something breaks
Paste back the error message Claude Code shows you, and ask me to look at it.
Most install issues are fixed in under a minute.

---

## What this prompt does (in plain English)

1. ✅ Checks Git and Node.js are installed
2. ✅ Clones our repo into `C:\SecureCRM` (or `~/SecureCRM` on Mac)
3. ✅ Switches to the working branch with the CRM code
4. ✅ Downloads all dependencies (~290 packages, takes 1-2 minutes)
5. ✅ Creates the database with your 2 user accounts and 12 sample products
6. ✅ Builds the optimized version of the app
7. ✅ Verifies the server starts and login works
8. ✅ Creates a one-click start file (`start-crm.bat` on Windows)
9. ✅ Tells you the URL, credentials, and how to start it tomorrow

That's the whole installation, no manual commands needed from you.
