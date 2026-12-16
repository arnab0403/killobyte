# Killobyte Admin

A private dashboard for the people who run Killobyte. It shows how many users there are, how many people visit each day, and how much each user compresses. It also lets an admin give beta access.

It is a separate Next.js app. It is not one of the repository's npm workspaces, so install and run it from this folder.

## What the numbers mean

| Page | Shows | Source |
| --- | --- | --- |
| Overview | Totals and 30-day charts | All of the collections below |
| Beta requests | Who asked to join the beta, as a beta user or a contributor | `betaUsers` |
| Users | Each account's latest IP, images, original size, compressed size and space saved | `users`, `optimizationResults` (Google Drive), `uploadCompressionUsage` (device uploads) |
| Without an account | The same sizes by IP address, for people who did not sign in | `uploadCompressionUsage` |
| Visitors | Distinct IP addresses per day, new and returning | `dailyVisits`, `visitorIps` |

- Days start at midnight in India. The free image limit in the main app still resets at midnight UTC (5:30 AM in India).
- Daily visits, device upload sizes and account IP addresses are recorded only from the release that introduced them. Google Drive totals include earlier work.
- An account's IP address appears after its next visit while signed in.
- An IP address is not exactly one person: people on the same Wi-Fi share one, and a phone gets another on mobile data.
- Records tied only to an IP address are deleted after 90 days, so the "Without an account" totals can go down.

## Set up

1. **Google sign-in.** In Google Cloud, create an OAuth client of type *Web application* for this dashboard. Add `http://localhost:3001/api/auth/google/callback` as an authorized redirect URI, and the production address when you have one.
2. **Settings.** Copy `.env.example` to `.env` and fill it in. Only the emails in `ADMIN_EMAILS` can sign in; an empty list admits nobody. After changing the list, restart the app; a removed admin then loses access straight away.
3. **Run it.**

   ```bash
   cd admin
   npm install
   npm run dev
   ```

   Open <http://localhost:3001>.

## Give beta access

1. **Add the person in Google first.** While the Google app is in "Testing" mode, only its test users can sign in. In Google Cloud, open **Audience**, then **Test users**, and add their email. Google has no API for this, so the dashboard cannot do it for you.
2. Open **Beta requests** and click **Give access**. The API emails them from `no-reply@killobyte.in`, using `beta-access-user.*` or `beta-access-contributor.*` from `apps/api/email-template`.
3. For contributors, invite their GitHub account to the repository yourself.

Each person is emailed once. If the email fails, they stay under "Waiting for access" and you can try again.

This needs `API_URL` and `ADMIN_API_SECRET` here, and the same `ADMIN_API_SECRET` plus `RESEND_API_KEY` on the API.

## Read-only database user

In production, give the dashboard its own MongoDB user that can read only the six collections it needs. It then cannot change data directly (beta access is given through the API), and cannot read sessions or Drive credentials. In `mongosh`, signed in as a database administrator:

```js
use killobyte
db.createRole({
  role: "adminDashboardReader",
  privileges: ["users", "optimizationResults", "uploadCompressionUsage", "visitorIps", "dailyVisits", "betaUsers"].map(
    (collection) => ({ resource: { db: "killobyte", collection }, actions: ["find"] }),
  ),
  roles: [],
})
db.createUser({ user: "killobyte_admin", pwd: passwordPrompt(), roles: ["adminDashboardReader"] })
```

Then set `MONGODB_URI=mongodb://killobyte_admin:<password>@<host>:27017/killobyte`.

## Deploy

1. Release the API first. It creates the new collections and starts recording visits.
2. Build with `npm ci` and `npm run build`, then run `npm run start` (port 3001) somewhere that can reach MongoDB privately. Do not open MongoDB to the internet for this.
3. Serve it over HTTPS and set `ADMIN_ORIGIN` to that exact address. Cookies are limited to HTTPS when the address uses it.

The repository's CI/CD workflow does not check or deploy this app.

## Checks

- `npm run typecheck`, `npm run lint` and `npm run build`
- `npm test` checks the admin allowlist, session tokens and every report against a disposable MongoDB. Set `TEST_MONGODB_URI` only to a disposable server.
