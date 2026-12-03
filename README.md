# KUTO Team Workspace: Vercel + Supabase edition

This is the online edition for Sanath, Nandana, Jishnu, Aswin, Nihal and Sreethu. It uses one shared Supabase database and private, confirmed team accounts. It is prepared for deployment, not already deployed.

## 1. Set up Supabase

Use a separate Supabase project for the tracker if possible. If you use the existing project, the new `kuto_team_workspace` table is prefixed and does not change tourism website tables. Do not run the tourism project's reset or seed scripts.

1. Open the project's SQL Editor.
2. Paste and run `supabase/setup.sql` once.
   Then run `supabase/group-chat.sql` in the same SQL Editor. For an existing installation, only the group chat SQL is new. It adds a messages table and a function for marking a mention read. No new Vercel variables or accounts are needed.
3. Under Authentication > Users, create the six email/password accounts. Use a different password for each person and confirmed emails. Each person should choose their own password privately; do not put passwords in Git or this chat. Existing confirmed accounts in this Supabase project also work.
4. Under the project's API settings, find the project URL, public anon/publishable key and backend service role key. Keep the service role key private.

There is no public signup. An account must match one of the six configured team emails to access the tracker. Other website users do not get access.

## 2. Create a separate private GitHub repository

Suggested name: `kuto-team-workspace`. Upload the contents of this deployment folder, including `api`, `lib`, `public`, `supabase`, `package.json` and `vercel.json`, into the repository root. Do not upload the enclosing folder as a nested directory. Do not upload `.env` files, your local SQLite database or service keys. Do not replace the tourism website repository.

## 3. Import it into Vercel

1. In Vercel choose Add New > Project and import the new repository.
2. Framework preset: Other. Root directory: repository root.
3. Output directory: `public`. No build command or dependency installation is needed.
4. Add these four environment variables to Production. Use a separate staging database and account setup if enabling Preview deployments.

| Variable | Value |
| --- | --- |
| SUPABASE_URL | Your selected Supabase project URL |
| SUPABASE_ANON_KEY | Public anon or publishable key |
| SUPABASE_SERVICE_ROLE_KEY | Backend-only service role key |
| KUTO_TEAM_MEMBERS | The JSON array below, with actual team email addresses |

```json
[
  {"email":"SANATH_EMAIL","member":"sanath"},
  {"email":"NANDANA_EMAIL","member":"nandana"},
  {"email":"JISHNU_EMAIL","member":"jishnu"},
  {"email":"ASWIN_EMAIL","member":"aswin"},
  {"email":"NIHAL_EMAIL","member":"nihal"},
  {"email":"SREETHU_EMAIL","member":"sreethu"}
]
```

Enter valid JSON as one environment variable value, without wrapping the entire array in extra quotes. Keep the member IDs unchanged and use six distinct emails. None of these environment variables should have a `VITE_` or `NEXT_PUBLIC_` prefix. The server role key is never sent to browser JavaScript.

5. Deploy. Share the generated HTTPS Vercel URL with your team. A custom domain is optional; your existing kuto.in site stays separate.
6. If you change environment values later, redeploy the project.

## 4. Verify before team use

- Sign in as Sanath. First access creates the 18 suggested tasks in the new shared table.
- Sign in as a teammate in a different browser. Edit a task, then check it is visible in Sanath's browser. Idle views poll every 20 seconds; switching back to the tab also refreshes it.
- Check that an unlisted or unconfirmed account cannot enter.
- Check sign-out and session expiry.
- Check stale-tab conflicts: two edits to the same saved version must not silently overwrite each other.
- Check that only Sanath can delete tasks, restore backups or change workspace settings.
- Download a JSON backup before starting real project work.

## Permissions and limits

All approved members can read and manage shared tasks. Daily updates and new comments must match the signed-in member. Sanath controls deletion, restoration and milestone settings. Completion fields validate checklist/evidence but do not constitute a cryptographic reviewer signature.

The database is protected by RLS with no browser grants. Vercel verifies Supabase Auth identity and team membership on every data request, then uses the backend service role key. Sessions use Secure, HttpOnly, same-site cookies; this edition requires HTTPS. The member dropdown is not authentication.

There are no automated emails, push notifications or GitHub issue synchronization. The app does not modify the tourism website. Simultaneous saves are protected by version checks; if a teammate saved first, reopen the task with fresh data and apply your change again.

The single-document workspace is intended for this small six-person team. It is bounded to 2,000 tasks and 2,000 daily updates. It is not a large-scale issue tracker.

## If the HTML download did not open

The original HTML is a local edition, not an online URL. File previews may not execute its scripts. This deployment package replaces that delivery path with a normal HTTPS site after you deploy it. Downloading or opening `public/index.html` directly will not start the online edition; it requires the Vercel API and Supabase setup.

## Group chat and mentions

Open **Group chat** for the shared team conversation. Type a teammate's @name or choose **@ Mention**, then send. The recipient sees a mention count in the portal and can open **My mentions** and choose **Mark read** on an individual message. Read status follows the member across devices. Active tabs check for new messages and mentions every 12 seconds. Chat history is separate from task backups.

## Development checks

Run `node --test tests/*.test.mjs`. Tests mock the Supabase boundary and do not connect to your real database. Deploying with actual Supabase credentials and checking two real accounts is still required; it was not possible in the authoring session.
