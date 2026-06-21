# GymSync 🏋️

Track gym sessions and meals with your friends. GitHub-style activity heatmap, shared profiles, real-time updates.

## Step 1 — Set up Firebase (free)

1. Go to https://console.firebase.google.com → **Add project** → name it (e.g. `gymsync`) → finish setup.
2. In the left sidebar: **Build → Authentication → Get started** → enable **Email/Password** sign-in method.
3. In the left sidebar: **Build → Firestore Database → Create database** → start in **production mode** → pick any region.
4. Go to **Project settings** (gear icon, top left) → scroll to **Your apps** → click the **`</>`** (Web) icon → register the app (any nickname) → copy the `firebaseConfig` object it gives you.
5. Open `src/firebase.js` in this project and paste your config into the `firebaseConfig` object near the top, replacing the placeholder values.

### Set Firestore security rules

In Firebase Console → **Firestore Database → Rules**, replace the default rules with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

This lets any logged-in user **read** everyone's data (so you can see your friend's activity) but only **write** to their own profile. Click **Publish**.

## Step 2 — Run it locally (optional, to test first)

```bash
npm install
npm run dev
```

Open the printed `localhost` URL, create an account, and confirm it works.

## Step 3 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: GymSync"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/gymsync.git
git push -u origin main
```

(Create the empty repo on GitHub first at https://github.com/new — don't initialize it with a README.)

## Step 4 — Deploy on Vercel

1. Go to https://vercel.com → sign in with GitHub.
2. **Add New → Project** → select your `gymsync` repo → **Import**.
3. Vercel auto-detects Vite. Leave settings as default → **Deploy**.
4. After ~1 minute you'll get a live URL like `https://gymsync-yourname.vercel.app`.

From now on, every `git push` to `main` auto-redeploys the live site.

## Step 5 — Share with your friend

Send them the Vercel URL. They create their own account on the same site — you'll both show up in each other's **Friends** tab automatically, with live-updating gym streaks and activity grids.

## Notes

- Your Firebase config (the values in `src/firebase.js`) is **safe to be public** — Firebase API keys are not secret; access is controlled by the security rules above, not by hiding the key.
- Free tier (Spark plan) comfortably covers personal use between a couple of friends.
