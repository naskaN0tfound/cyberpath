# CYBERPATH

A 90-day, offline-first learning tracker that takes you from complete beginner to ethical-hacking fundamentals. Plain HTML, CSS and JavaScript. No build step, no backend, no accounts, no paid APIs. All progress is stored on your device.

## What is inside

- **Home**: progress ring, current day/week/topic, streak, study time, 90-day map, study calendar, badges, Continue button
- **Roadmap**: 12 weeks, 90 daily lessons, each with Theory (15 min), Practical (30), Project (10) and Notes (5)
- **Projects**: all 12 roadmap projects with difficulty, status, checklist, notes and completion %
- **Resources**: the 8 requested free platforms plus a few extras, with category and free/paid info
- **Notes**: create, edit, delete, search, categorise, autosave
- **Practice lab** (from Home): a safe pretend Linux terminal with 8 missions, six visual tools (subnet calculator, TCP vs UDP stepper, port cheat sheet, chmod calculator, password strength, encode/hash), and a 5-question quiz for every week
- **Operation Blackout** (from Home or Lab): a story hacking game. You are GHOST, an authorised tester for a fictional power company. 7 missions (Linux, scope and scanning, password cracking, permissions, log hunting, SQL injection concept, packet capture and reporting) with matrix rain, a trace meter, stars, ranks and a breach animation. Everything is simulated in the page.
- **Hacker tip** on Home, a new defensive or educational tip each day
- **Settings**: dark/light theme, JSON export/import, reset with confirmation, study reminder

All exercises use your own devices or authorised training platforms (TryHackMe, PortSwigger, OverTheWire, picoCTF, local VMs).

## Install on iPhone

1. Deploy the folder (see below) so it has an `https://` address. iOS only enables the service worker over HTTPS.
2. Open the address in **Safari** on your iPhone.
3. Tap **Share**, then **Add to Home Screen**, then **Add**.
4. Open CYBERPATH from the Home Screen. It runs full screen and works offline after the first load.

## Deploy free on GitHub Pages

1. Create a new public repository on github.com (for example `cyberpath`).
2. Upload everything in this folder to the repository root (`index.html` must be at the top level).
3. Go to **Settings, Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
4. After a minute your app is live at `https://YOUR-USERNAME.github.io/cyberpath/`.

All paths are relative, so it works in a sub-folder. Cloudflare Pages and Netlify (drag the folder onto the dashboard) work the same way.

## Run locally

```
python -m http.server 8000
```
Then open http://localhost:8000. Service workers work on `localhost`.

## Updating after you change a file

Edit `VERSION` at the top of `sw.js` (for example `cyberpath-v2`). Installed copies fetch the new files on the next launch.

## Backups

Progress lives in the browser's storage on this device. Use **Settings, Export** now and then. Deleting Safari website data or the Home Screen app can erase it, and **Import** restores it.

## Notes on reminders

Phones cannot run scheduled notifications for a web app without a server. CYBERPATH shows the reminder when you open the app after your chosen time (and as a system notification where the installed app has permission).

## Files

```
index.html  manifest.json  sw.js
css/styles.css
js/curriculum.js   90-day curriculum, projects, resources
js/store.js        state, persistence, streaks, badges, export/import
js/lab.js          sandbox terminal, visual tools, quiz runner
js/game.js         Operation Blackout game
js/quizzes.js      60 quiz questions
js/tips.js         hacker tips
js/app.js          router and all views
icons/  fonts/
```
