FLOODWATCH CHENNAI — FULL SINGLE-ADMIN ADD-ON

FILES INCLUDED
- Existing public website: index.html, style.css, script.js, drainage-map.js
- New public integration: supabase-config.js, public-data.js
- New admin portal: admin-login.html, admin-login.js, admin.html, admin.js, admin.css
- Database/security setup: supabase-setup.sql

IMPORTANT DATA PRESERVATION
Keep your existing data/chennai_drains_complete.geojson file exactly where it is.
It is not included in this package and is not modified. The drainage map code is retained.

SETUP (DO THESE IN ORDER)
1. Create a Supabase project at https://supabase.com/ and open its SQL Editor.
2. Open supabase-setup.sql, copy the whole file and run it. This creates tables, indexes,
   admin-check function, audit triggers and Row Level Security policies. It also seeds
   the existing 2017–2021 monthly reference rainfall values (duplicates are skipped).
3. In Supabase Authentication > Users, create your one administrator user with email and
   a strong password. Disable public sign-ups in Authentication settings after creating it.
4. Copy that user's UUID from Authentication > Users. In SQL Editor run:
   insert into public.floodwatch_admins(user_id) values ('PASTE-USER-UUID-HERE');
   Replace the placeholder with the exact UUID. Do not add a second user.
5. In Supabase Project Settings > API, copy Project URL and anon/public key.
6. Open supabase-config.js and replace the two PASTE... values. Use only the anon/public
   key here. NEVER use the service_role key in browser files, GitHub, or Vercel.
7. Copy all included files into your existing FloodWatch project folder, replacing the
   matching public files and adding the new admin files. Do not delete the data folder.
8. Local test: run `py -m http.server 8000` from the project folder, then open
   http://localhost:8000. Public site: http://localhost:8000/index.html
   Admin login: http://localhost:8000/admin-login.html
9. Test the admin login. Add/edit a rainfall record and confirm the public rainfall graph
   updates after refreshing the public page. Submit a test flood report on the public site,
   then review it in Admin > Flood reports. Add an inspection and check Activity log.
10. Deploy the whole project folder to your existing GitHub/Vercel deployment. Ensure
    supabase-config.js is included in the deployed files.

SECURITY NOTES
- The browser anon key is designed to be public; database RLS policies enforce access.
- Never expose Supabase service_role key.
- Only a UUID manually inserted into floodwatch_admins can pass the admin check.
- Public visitors can submit pending flood reports but cannot read, edit or delete reports.
- Only the admin can manage rainfall, moderate reports, manage inspection records and read logs.
- Flood report verification is a project moderation label, not an official flood alert.
- Drainage inspection entries are separate from the original GeoJSON and do not modify it.

LIMITATIONS
- This remains a student educational platform, not an emergency response system.
- The rainfall chart uses the published records in the database when available; if Supabase
  is not configured or no records are published, the existing bundled dataset remains visible.
- A public report form is added before the About section; existing feature sections remain.
