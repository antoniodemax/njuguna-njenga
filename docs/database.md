# Site database: setup and upkeep

The projects, skills and certifications come from a Supabase database. The owner edits them at `/admin`, which has a tab for each. Until the database is connected, the site runs from the snapshots saved in `src/content/*.snapshot.json` and `/admin` says "Database not connected".

## One-time setup

1. **Create the project.** At supabase.com, create a new project. From Project Settings > API, copy the project URL and the anon (publishable) key.
2. **Create the tables.** Open the SQL editor, paste all of `supabase/migrations/0001_projects.sql`, and run it. Then do the same with `0002_skills_certifications.sql`, which also fills in the skills and certifications that were on the site before the database.
3. **Create the owner's account.** Authentication > Users > Add user, with his email and a password. Copy the user's id.
4. **Allow him to edit.** In the SQL editor, run:
   ```sql
   insert into public.owners (user_id) values ('<the user id>');
   ```
5. **Close public sign-ups.** Authentication > Sign In / Providers > turn off "Allow new users to sign up". (Only people in `owners` can change anything either way; this just keeps strangers from creating accounts.)
6. **Connect the site.** Put the URL and anon key in `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and add the same two variables in Vercel > Settings > Environment Variables.
7. **Copy the current projects in.** Create `.env.local` (it is git-ignored) with the service role key from Project Settings > API:
   ```
   SUPABASE_SERVICE_ROLE_KEY=<service role key>
   ```
   Then run `npm run seed`. It uploads the six screenshots and adds the six projects, and refuses to run if the table already has rows.
8. **Deploy.** `npm run build` now reads the database and refreshes the snapshot. Commit the refreshed snapshot and deploy.

The service role key bypasses every rule in the database. It belongs only in `.env.local` on the machine that runs the seed. Never put it in `.env`, which is committed, or in Vercel.

## How edits reach visitors

- **Straight away:** every page load fetches the current list from Supabase and swaps it in.
- **In the page's HTML** (what search engines and offline visitors get): at the next build. To make that automatic, create a Deploy Hook in Vercel (Settings > Git) and a Database Webhook in Supabase (Database > Webhooks) on the `projects` table that sends a POST to it for insert, update and delete.

## If something looks wrong

- **`/admin` says "This table does not exist yet":** a file in `supabase/migrations` has not been run (step 2).
- **`/admin` says "This account is not allowed to make changes":** the signed-in user's id is not in `owners` (step 4).
- **The admin stops loading after a quiet spell:** free Supabase projects can be paused after a period with no activity. Resume it from the Supabase dashboard. Visitors still see every project meanwhile, from the snapshot.
- **A forgotten password:** Authentication > Users > the owner's row > Send password recovery, or set a new one there.
