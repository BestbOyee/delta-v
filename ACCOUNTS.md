# Player accounts setup

Accounts use Firebase (from Google) for two things:

- **Authentication** holds the username and password.
- **Firestore** holds one profile per player: name, records, leaderboard, ships, codex, settings and keys.

The game talks to Firebase over plain HTTPS, so there is no server and no library to install.
Players do not need email. A username is stored inside Firebase as `name@deltav.local`.
There is no password reset mail, because there is no email.

Until the two values in `firebase-config.js` are filled, the game runs as before with local saves only.

## Steps (about 10 minutes, free plan)

1. Open <https://console.firebase.google.com> and sign in with a Google account.
2. Click **Create a project**. Give it a name, for example `delta-v`. You can turn off Analytics. Click **Create**.
3. In the left menu open **Build → Authentication**. Click **Get started**.
4. Open the **Sign-in method** tab, click **Email/Password**, switch **Enable** on, and click **Save**.
5. In the left menu open **Build → Firestore Database**. Click **Create database**.
   Pick **Production mode** and a region near you. Click **Enable**.
6. Open the **Rules** tab. Delete the text there, paste the contents of `firestore.rules`, and click **Publish**.
   This lets a player read and write only their own profile.
7. Click the gear icon → **Project settings**. Scroll to **Your apps**, click the web icon `</>`,
   give the app a name such as `delta-v`, and click **Register app**.
8. Copy these two values from the `firebaseConfig` box into `firebase-config.js`:
   - `apiKey`
   - `projectId`
9. Commit and push. Vercel deploys the site in about a minute.

## Check it works

1. Open the site and type a username and a password (6 or more characters).
2. Click **Create Account**. The panel should say "SIGNED IN AS …" with "SAVED".
3. Play a game, then open the site in a private window or on a phone and sign in with the same name.
   The records and settings should be the same.

## Limits to know

- Records are saved by the player's browser. A player who edits the code can set their own records.
  Host side checks for a match are a separate task.
- The Firebase free plan (Spark) is enough for a small game. Check the current limits on the Firebase pricing page.
- If a sign-in fails because of the request limit, wait a minute and try again.
