# School Connect | Online pilot

This release supports one school per dedicated Supabase project. Use synthetic records until the school has approved the pilot, tested access and verified its recovery process. The public repository must never contain private keys, student files or passwords.

## Activate the online build

1. Use a fresh, school-authorized free Supabase project. Check for existing data first. In Authentication, disable public sign-ups. Create the administrator in Authentication → Users with a verified email and a unique password. Confirm the identity and copy that user's UUID.
2. In SQL Editor run supabase/install.sql once. Then replace the placeholder in supabase/admin.sql with the verified administrator UUID and run that file. Verify exactly one returned row. Never run tests/access.sql against a hosted project.
3. In the supplied site folder edit config.js with the Supabase HTTPS project URL (no trailing slash) and its sb_publishable_ key. Never include the secret or service role key. A blank configuration disables sign-in. For a source rebuild use Node 22.12 or newer, npm ci and npm run build, then edit dist/config.js.
4. Upload only the contents of site (or dist after a rebuild), including _headers, to a free Cloudflare Pages direct upload project. Do not publish this archive, SQL, or school records. Verify HTTPS and the sign-in page before distributing a link.
5. In School admin sign in with the administrator email. Set the school name and year, check subject maxima, and create synthetic students. Class options cover standards 1–8. IDs must be unique and permanent.
6. For each guardian, verify the relationship through the school. Create a distinct account in Supabase Authentication → Users. Use a verified email or an administrator-issued alias such as p0001@school.invalid for a parent without email. For an alias, the parent types p0001. Alias accounts require manual password resets by the project operator. Share credentials privately. In Parents & links use the exact Auth UUID as Guardian ID, choose only verified children and save. To remove access uncheck all linked children and disable that account in Auth.
7. Create an assessment, download its template and enter numeric scores or AB for absence. A blank subject means missing. Keep the header and IDs intact. Check the preview. Save draft and publish only after review. Publishing replaces earlier marks for the same student and exam. An incomplete result has no total percentage.
8. Test on two independent phones with separate parents. Check that drafts stay hidden, one family cannot see another, and the correct results appear after publishing. Check Tamil, report printing, and sign-out. A visible parent tab refreshes roughly every 30 seconds. Reloading requires sign-in again.

## Operations

Use one administrator at a time. Concurrent or unconfirmed saves require a fresh sign-in and review. The pilot stores one versioned school document in PostgreSQL and records the actor, save time, version and result count. The audit log does not retain every previous document. Before imports, export a database backup using the approved school process, encrypt it, and test restoring it in a separate restricted project. Keep original authorized workbooks securely. Historical school settings are shared across reports. Use a separate migration plan before changing years. Notifications are in-app and read flags reset when leaving the page. No SMS, teacher portal or automatic email is included.

For an access incident disable affected accounts and remove their links, restrict distribution, and notify the designated school administrator. Data already displayed may remain visible until sign-out or refresh. Access checks run on the server for each request.

## Developer checks

Run npm test and npm run build. For disposable PostgreSQL checks install @electric-sql/pglite locally with npm install --no-save --package-lock=false @electric-sql/pglite and run node tests/pgcheck.mjs. The harness simulates authenticated identities. It does not test the hosted authentication provider. npm run dev remains an isolated demo with synthetic credentials. The default production build requires an online connection.
