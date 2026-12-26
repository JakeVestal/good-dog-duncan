# Good Dog Duncan

A shared potty-training log for one Rottweiler puppy. It is a static site (`docs/`) that installs on a phone like an app, with Firebase keeping everyone's phones in sync.

## Try it on this computer

```
npm start
```

- http://127.0.0.1:4173/?demo=1 shows sample data and saves nothing.
- http://127.0.0.1:4173/ is the real app. Until Firebase is connected, it saves to that one browser only.

## Connect Firebase (about 10 minutes, free plan, no card)

1. At https://console.firebase.google.com create a project. Turn Google Analytics off.
2. **Authentication**: get started, then enable **Email/Password**.
3. **Authentication > Users > Add user**: make one family account with a long password. All phones share it. Copy its **User UID**.
4. **Firestore Database**: create a database in **production mode**, in the region nearest you.
5. Copy `firestore.rules.example` to `firestore.rules` (git ignores it). In the copy, replace `PASTE_FAMILY_USER_UID_HERE` with the UID. Paste the whole file into **Firestore > Rules** and publish it.
6. **Project settings > Your apps**: add a web app (skip Hosting). Copy the `firebaseConfig` values into `docs/config.js`, replacing `null`.

The config values are meant to be public. The rules are what keep other people out, so do step 5 before using the app. Never put the family password in this repository.

## Publish on GitHub Pages

Push to a GitHub repository, then **Settings > Pages > Deploy from a branch > main, /docs**. On a free GitHub plan the repository has to be public. The code contains Duncan's name and birthday, but no family names and none of your logs.

## Put it on each phone

- **iPhone**: open the site in Safari, Share, **Add to Home Screen**. Open it from the new icon and sign in there. The installed app doesn't share Safari's sign-in.
- **Android**: open it in Chrome, menu, **Install app** or **Add to Home screen**.

Each phone signs in once and picks whose phone it is.

## How the countdown works

The next trip is the earliest of these:

- 3 hours after his last pee (5 if that lands overnight, but never past wake-up)
- 15 minutes after he eats or drinks
- right away when he wakes up or finishes playing
- 15 minutes after a trip where nothing happened

Hours, mealtimes, bedtime and turn times are under **Duncan > Settings**. Raise the hours as he grows.

## Code

| File | Job |
|---|---|
| `docs/js/logic.js` | Countdown, turns, routine and statistics. Tested by `npm test` |
| `docs/js/store.js` | Firebase sync, or this-browser-only storage |
| `docs/js/app.js`, `charts.js` | Screens and charts |
| `art/` | Original storybook scenes and the script that paints them |
| `docs/sw.js` | Opens the app without a signal |
| `docs/vendor/firebase` | Firebase 13.5.1 browser library, copied in so the app works offline |
