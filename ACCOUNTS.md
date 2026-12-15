# Player accounts

Accounts are optional and need no setup. There is no server and no account with any company.

## How it works

- **Create Account** makes a username and password account on this device.
- While signed in, the full profile (records, leaderboard, ships, codex, settings and keys) saves to that account.
- The account also syncs across devices with the same public MQTT brokers that Battle Royale uses (`shiftr.io`, `HiveMQ`, `test.mosquitto.org`).
- The synced copy is locked with AES-GCM. The key comes from your password (PBKDF2). The password itself is never sent or stored.
- On another device, type the same username and password and click **Sign In**. The profile loads there.
- Numbers such as best wave and best score keep the higher value when two devices differ.
- **Sign Out** goes back to the normal local save. **Sign In** loads the account again.
- The account name is also used as the Battle Royale callsign.

## Limits to know

- The locked copy sits on a public broker. Other people can see the scrambled bytes, but cannot read them without the password.
- There is no password reset. Keep the password safe.
- If no broker is reachable (offline, or the site is blocked), the account still works on this device with its last saved copy. Sync runs again on the next sign-in or reload with a connection.
- Clearing the browser site data removes the local copy. Sign in again to get the copy from the broker.
- The MQTT brokers are free public servers. They can drop old retained messages at any time.
