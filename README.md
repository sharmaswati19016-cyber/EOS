# EOS · End of Session

**Leave the seat as you found it.**

Eos is a Chrome extension that clears your logins and traces from a shared computer's browser, so the next person starts clean. It comes with a small admin dashboard that shows how often each room is cleaned, without ever showing who anyone is.

Built for **SafeSpace Hacks**.

**Quick links**

- **Download the extension:** [Latest release (eos-extension-v1.zip)](https://github.com/sharmaswati19016-cyber/EOS/releases/latest)
- **Admin dashboard:** [eos-swati17.vercel.app](https://eos-swati17.vercel.app)

---

## The problem

Priya finishes an assignment in the college computer lab. She closes the tab but never signs out of Gmail, and the browser still has her cookies, history, and maybe a saved password. Rahul sits down next, opens the browser, and her Gmail is right there. No hacking needed.

Eos fixes this in one click. Priya presses **End session**, confirms, and gets a receipt. Rahul sits down to a clean browser.

---

## Use Eos, start to finish

> **Safety first:** a cleanup really deletes browser data. When you try Eos, use a **guest or throwaway Chrome profile**, never your everyday one. Use test accounts or sites you own, not your real accounts.

### 1. Install

1. Download `eos-extension-v1.zip` from the [latest release](https://github.com/sharmaswati19016-cyber/EOS/releases/latest).
2. Unzip it to a folder.
3. In Chrome, open `chrome://extensions`.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
6. Click the puzzle-piece icon and **pin** Eos to the toolbar.

### 2. First run: set up the computer (once per PC)

This is what a lab admin does once on each machine.

1. Click the Eos icon. The **Welcome** screen explains what Eos does. Press **Get started**.
2. On **Settings**, choose a **Place Profile** (Home, Lab, or Public) and type a **room name**, for example `Lab 3`. Press **Save and continue**.

The choice is saved on that device. After this, Eos opens straight on the Home screen, and the Welcome screen is only a tap away through **What is Eos?**.

### 3. Every use: end a session

1. Click the Eos icon. **Home** shows the sites you are **likely logged in** to.
2. Press **End session**.
3. The **Confirm** screen lists exactly what will be removed and warns you to save your work first. Press **Clean and close tabs** to continue, or **Go back** to cancel.
4. Eos cleans the browser and closes your tabs.
5. The **Session Receipt** shows what was cleared and what was not. Press **Done**.

Open any site you were logged in to and you will be asked to sign in again.

### 4. See it on the dashboard

Each cleanup sends one anonymous record to the dashboard. See [Admin dashboard](#admin-dashboard) below to look at it.

---

## Place Profiles

A profile decides how strict the cleanup is. It is set once per computer in Settings.

| Profile | Use it for | What happens |
|---|---|---|
| **Home** | Your own computer | Gentle. Removes logins only for the sites Eos detected, and keeps your history. |
| **Lab** | School or office labs | Closes tabs and does a full wipe of cookies, cache, history, saved form data, saved passwords, and the downloads list. |
| **Public** | Libraries, cafes, kiosks | Same full wipe as Lab, with stronger reminders. |

---

## Admin dashboard

The dashboard is for the person who looks after the computers, such as an IT admin. It shows **counts per room, never who anyone is**.

**Live dashboard:** [eos-swati17.vercel.app](https://eos-swati17.vercel.app)

**Demo admin login**

- Email: `eos.demo.admin@gmail.com`
- Password: `@admin123`

This is a read-only demo account made for testing. It can view the dashboard but cannot change anything.

**What you will see**

- **Tiles:** cleanups today, failed today, and active rooms today.
- **Last 7 days:** a bar chart of cleanups per day, with failures marked.
- **Rooms table:** for each room, its profile, cleanups today, cleanups in the last 7 days, failures, and the time of the last cleanup. This shows an admin which rooms need a reminder poster.
- **Sample data:** some rows are demo data so the chart is not empty. A banner says so, and a checkbox lets you hide the sample rows. Any cleanup you run yourself shows up as a real row.

### Try it in 3 minutes

1. Install Eos in a throwaway Chrome profile (steps above) and finish the first-run setup. Use a room name like `Test Lab`.
2. Log in to a site you own or a test account.
3. Open Eos, press **End session**, confirm, and read the receipt.
4. Reload the site. You are logged out.
5. Open the dashboard, sign in with the demo login, and press **Refresh**. Your cleanup appears in the Rooms table.

---

## Privacy by design

Eos collects as little as possible.

| Sent to the dashboard | Never sent |
|---|---|
| Room name | Site names or URLs |
| Profile (Home, Lab, Public) | Your name or any identity |
| Result (pass or fail) | Cookies, history, or any browsing data |
| Number of logins cleared | |
| Time of the cleanup | |

Login detection and the cleanup itself happen entirely on the computer. Cleanup works with no internet. If the device is offline, the log record waits in a local queue and is sent later.

---

## How it works

1. **Detect:** Eos reads cookies, groups them by site, and flags sites with session or login-looking cookies as *likely* logged in. This is a heuristic, so the receipt says "likely", never "definitely".
2. **Confirm:** it shows what will be removed. Cleanup deletes real data, so it always asks first.
3. **Clean:** it uses Chrome's `browsingData` API, either for the detected sites only (Home) or the whole browser (Lab and Public).
4. **Receipt:** it tells you what was cleared and what was not.
5. **Log:** it sends the minimal record above to Supabase, with an offline queue as a fallback.

**Built with:** Manifest V3, TypeScript, React, Vite, Tailwind CSS, Recharts, Supabase (database and Auth), and Vercel for the dashboard.

**Repository layout**

- `src/`, `public/`: the Chrome extension
- `eos-admin/`: the admin dashboard

### Build from source

```bash
npm install
npm run build
```

Then load the generated `dist` folder with **Load unpacked**, as in the install steps.

---

## Security notes

- The extension uses only Supabase's public key. It can **insert** records and cannot read or edit anything, enforced with Row Level Security.
- Only signed-in admins listed in the `admins` table can read the logs.
- Admin accounts are created by the project owner. There is no public sign-up.
- No service-role key or other secret is stored in the extension, the dashboard code, or this repository.
- Everything shown in the UI is rendered as plain text, never as injected HTML.
- It asks for only the browser permissions the features need.

---

## Limitations

Eos is honest about what it does not do.

- It cleans the **browser session**. It does not make the machine "safe".
- It does not remove files you saved to disk, or data in other browsers.
- Login detection is a heuristic and can miss a site or flag one that is not a real login.
- A Chrome profile signed in to a Google account keeps its Google cookies. Use a guest or dedicated profile on shared PCs.
- Settings are not locked yet, so anyone using the computer can open Settings.
- Cleanup deletes real data, so always test in a throwaway profile.

---

## Future work

- Lock the profile and room name through Chrome managed policy, so users cannot change them.
- An invite flow so an institution can add its own admins without touching the database.
- A setup guide for running Eos at a school or library.

---

## Credits

Built for **SafeSpace Hacks** with AI assistance from Claude (Anthropic) for code and documentation. Design, testing, and decisions are my own.
