# School Connect | Online pilot

This release supports one school per dedicated Supabase project. Use synthetic records until the school has approved the pilot, tested access and verified its recovery process. The public repository must never contain private keys, student files or passwords.

## Activate the online build

1. Use a fresh, school-authorized free Supabase project. Check for existing data first. In Authentication, disable public sign-ups. Create the administrator in Authentication → Users with a verified email and a unique password. Confirm the identity and copy that user's UUID.
2. In SQL Editor run supabase/install.sql followed by supabase/roster.sql once. Then replace the placeholder in supabase/admin.sql with the verified administrator UUID and run that file. Verify exactly one returned row. Never run tests/access.sql against a hosted project.
3. In the supplied site folder edit config.js with the Supabase HTTPS project URL (no trailing slash) and its sb_publishable_ key. Never include the secret or service role key. A blank configuration disables sign-in. For a source rebuild use Node 22.12 or newer, npm ci and npm run build, then edit dist/config.js.
4. Upload only the contents of site (or dist after a rebuild), including _headers, to a free Cloudflare Pages direct upload project. Do not publish this archive, SQL, or school records. Verify HTTPS and the sign-in page before distributing a link.
5. In School admin sign in with the administrator email. Set the school name and year, check subject maxima, and create synthetic students. Class options cover LKG through standard 8. IDs must be unique and permanent.
6. For each guardian, verify the relationship through the school. Create a distinct account in Supabase Authentication → Users. Use a verified email or an administrator-issued alias such as p0001@school.invalid for a parent without email. For an alias, the parent types p0001. Alias accounts require manual password resets by the project operator. Share credentials privately. In Parents & links use the exact Auth UUID as Guardian ID, choose only verified children and save. To remove access uncheck all linked children and disable that account in Auth.
7. Create an assessment, download its template and enter numeric scores or AB for absence. A blank preserves the previous score, or stays missing for new results. Keep the header and IDs intact. Check the preview. Save draft and publish only after review. Publishing replaces earlier marks for the same student and exam. An incomplete result has no total percentage.
8. Test on two independent phones with separate parents. Check that drafts stay hidden, one family cannot see another, and the correct results appear after publishing. Check Tamil, report printing, and sign-out. A visible parent tab refreshes roughly every 30 seconds. Reloading requires sign-in again.

## Operations

Use one administrator at a time. Concurrent or unconfirmed saves require a fresh sign-in and review. The pilot stores one versioned school document in PostgreSQL and records the actor, save time, version and result count. The audit log does not retain every previous document. Before imports, export a database backup using the approved school process, encrypt it, and test restoring it in a separate restricted project. Keep original authorized workbooks securely. Historical school settings are shared across reports. Use a separate migration plan before changing years. Notifications are in-app and read flags reset when leaving the page. No SMS, teacher portal or automatic email is included.

For an access incident disable affected accounts and remove their links, restrict distribution, and notify the designated school administrator. Data already displayed may remain visible until sign-out or refresh. Access checks run on the server for each request.

## Developer checks

Run npm test and npm run build. For disposable PostgreSQL checks install @electric-sql/pglite locally with npm install --no-save --package-lock=false @electric-sql/pglite and run node tests/pgcheck.mjs. The harness simulates authenticated identities. It does not test the hosted authentication provider. npm run dev remains an isolated demo with synthetic credentials. The default production build requires an online connection.

## Student and marks imports

Use Students for roster uploads and Import & publish for marks. Select all classes, a class, or a class and section. Class-specific assessments restrict the selection. Templates accept Admission No or EMIS or both. Store both as text before typing into Excel. Do not use a class roll number. Each populated worksheet needs its own header. Remove notes and unrelated worksheets. In a whole-school roster each row needs class and section. Within a selected scope those fields can be omitted. Use whole-school import or the student editor to move students between classes. Review name changes carefully. Identifiers already assigned are locked. A row containing only a previously unknown identifier creates a new record. To add a second identifier include the first as well.

Delete on Students archives the student, unlinks parents and removes pending draft rows. Restore recovers published results. Verify and re-link the parent separately. In Import & publish choose an assessment and expand the manual editor to change or withdraw a published result. Review draft rows again after changes. A deleted published result is withdrawn from reports. Historical published batches remain in the admin workspace.

## Administrator corrections and family accounts

In Students, Edit can now correct both identifiers. This supersedes the earlier identifier lock. The permanent internal ID stays the same. Do not reuse a record for another child. Class changes preserve existing marks and drafts. Review drafts after moves before publishing.

In Import & publish select an assessment, expand the individual marks editor and search by name or identifier. A pending draft loads first. Load published marks to compare. Save marks as draft keeps the correction private. Save and publish replaces the entire result including cleared cells. Discard draft row leaves published results unchanged. Delete result also clears that pending row.

Deploy supabase/functions/create-family with JWT verification enabled. Configure the allowed site origin in index.ts for a different deployment. The service uses built-in Supabase environment variables. Run node --test tests/family.mjs for isolated provisioning tests. No school data or service key belongs in the frontend.

In Parents & links, enter a verified guardian name and one EMIS or admission number per child. Review matched names and existing links with the school before confirming. Give the generated login and password privately to the verified guardian, then hide the credentials. Login IDs use the school.invalid alias and require manual resets in Supabase Auth. If creation is interrupted, check the guardian directory and Supabase Users before retrying. An Auth user created before a save conflict is unlinked and has no school access. Verify any unlinked account independently before granting access. Use Manage links for existing accounts.

## Classes 1–8 contact directory

Use **Parents & links** in the admin portal. The directory appears when the admin workspace has a top-level contacts array. Keep this array outside the student and school objects so the parent read function excludes it. Entries use the stable studentId, phone, earlier ending, father, mother and guardian where available. No roster or login secrets belong in the site files.

1. Search by student, EMIS or mobile and filter missing, different or shared numbers. Edit phone changes just this student. Clearing a phone is supported. A confirmed change removes that child's link from the matching old phone login, leaving other children untouched. Check other accounts separately.
2. Independently confirm who controls the phone and whether the school authorizes access for each child. In Review access, only the selected child starts checked. Select any verified siblings individually. Confirm the name and authorization, then create the login.
3. Give the random password privately to that guardian. Hide credentials immediately. Use Manage links for an existing account after verifying the account holder. Do not reassign an old account to another person. Account recovery is handled by the authorized Supabase operator.
4. The parent signs in with the ten-digit mobile and school-issued password. No SMS is sent. Until marks are published the parent sees an empty results screen. Deploy the matching create-family function with JWT verification enabled before enabling the directory.

## Recovering an interrupted family login

Apply supabase/family-retry.sql once after the base schema and before deploying the updated create-family function. The hosted private save routine is patched in place. On new installations the public save routine already uses a revision-scoped update. Keep JWT verification enabled.

If login creation is interrupted, wait at least 90 seconds, sign in again and check the linked accounts. For an unlinked phone, verify the guardian and selected children again before retrying. The server can recover only an eligible, unused school-issued login. It reserves the attempt for 90 seconds and generates a fresh password. A linked account, a previous sign-in, an active session or a school administrator prevents recovery. Accounts predating the marker require a separate operator review. Never add a blanket exception for existing accounts.

Run node --test tests/family.mjs for the provisioning checks. The disposable database test tests/family-save.sql exercises a copy of the hosted private routine with temporary tables and fictional users.

## First sign-in for approved families

For the invitation flow, apply supabase/activation.sql after family-retry.sql. Deploy create-family with JWT verification enabled. The separate activate-family function serves first-time parents without sessions, so its platform JWT setting is off. It checks an expiring private activation code through service-only database routines before creating an Auth identity. For a new installation initialize an empty top-level invitations array in the admin document. Never place school records, live codes or service keys in the repository.

On the hosted project apply activities.sql and simple.sql after activation.sql. Deploy admin-mobile with platform JWT verification off for pre-login password verification. Keep admin lookup service-only. Set the approved ten-digit admin number in School setup. Existing email sign-in remains available.

1. In Parents & links, select a class or search a class and section. Print login slips covers every filtered approved family across pages. To deliver individually choose Login slip and Copy private link. Never share these in groups.
2. The guardian opens the private link or scans the slip on a personal device, then enters the registered mobile number and its first four digits followed by school. No separate code or password change is required. First use must be within seven days of issue. Reprinting during that period keeps the original expiry.
3. The private link contains the secret part of the credential. The browser remembers it after successful sign-in, even after sign-out. On shared devices clear site data. Retain the slip securely to use another device. For a lost or exposed slip remove access and reset the account through Supabase. Previously linked parents keep their existing passwords.
4. For shared numbers select only children approved for the same guardian. Verify the selected child tab before checking marks and activities. Use synthetic families for testing.
5. Create assessments, import marks, resolve errors and publish. Add school-wide or class activities on School overview. Refresh by signing in again if another user changed the roster.

Run npm test, node --test tests/family.mjs tests/activation.mjs and npm run build.

## Changes to family access

Apply the updated hosted activities.sql and then revoke.sql. The private family_links view covers Classes 1–8. A mapped phone on hold has no access to records. Review shared or conflicting numbers and confirm only authorized children. For an existing family, Confirm same guardian adds one child. Reissue a pending slip after adding children.

Revoke access removes the selected child from all parent links and pending slips. Server reads enforce the change on the next request. An open screen may show previously downloaded data until refresh. Saving a verified unique replacement phone issues a fresh slip for that child. The starter password follows the new number. An existing account requires guardian verification before linking. Never reassign an old account to a different person. For recycled numbers, remove old access and arrange a secure account reset before reuse.

## Separate slips for shared numbers

Apply shared-slips.sql after activation.sql and deploy the matching activate-family function and client together. Each isolated invitation uses a separate Auth identity even when the mobile number is shared. The mobile number and password format on the login screen remain unchanged. The private link identifies the authorized account. On a shared device open the intended student's own slip to switch accounts. Never infer permission for all children from the phone number. Hand each slip directly to the authorized guardian, especially when earlier phone records differ. Confirm the student name and identifier on the slip. Do not post slips in groups.

## Class subjects and practice upload

Open Import & publish and use Test Excel upload with School-Connect-Sample-Marks.xlsx. The practice validator uses an isolated sample roster, runs locally and cannot write school records. An unchanged sample should show 10 classes and 30 valid rows. For an error check, replace a mark with 101. AB means absent and 0 means zero.

For live entry, create an assessment for a single class or select All classes to create a separate assessment for each grade. LKG through Class 3 have Tamil, English, Maths and EVS. Classes 4 through 8 replace EVS with Science and Social Science. Set the marks maximums on the assessment form. Previous exams retain the subjects originally saved. Download the selected assessment's Excel template for real students. Select the correct class and section before importing. Review and save a draft before publishing.

Test Excel upload also checks a complete class roster with sample marks. Use one sheet per class with all sections and one row per enrolled student. Label sample sheets SAMPLE - followed by the class. The regular import rejects sheets with that prefix. Never distribute a roster workbook to families or use sample marks as real scores.

The regular marks picker also recognizes labelled sample sheets and routes the entire workbook to local validation. This path cannot create drafts or publish marks. For a legacy all-class exam with no results or batches, Split assessment by class replaces it with a separate exam for each grade after confirmation. It preserves existing subject maximums and defaults a new EVS subject to 100.

## Private report preview

From Reports & analytics choose the sample Excel file, or use View sample report after a successful test in Import & publish. Filter by class, section or student name. The average uses complete student percentages. Sample rows are available only in the signed-in admin tab and are discarded on refresh, sign-out or Clear preview. Published results remain separate.

## Bulk import and stored sample

In Import & publish, use the Assessment or Import class selector to choose All classes. The group includes class assessments with the same base name and date. Select a single grade to enable section filtering. For All classes, use Download bulk template and Bulk import Excel. Each tab covers one class and all sections. Enter marks, upload once and check the score table. Save all drafts creates one draft per populated class together. Check Saved drafts and publish each class separately from Import history. Resolve all validation errors before saving. Blank entries retain previous published scores. Use AB for absence.

The preloaded school sample is stored separately in the admin-only sampleMarks field. It contains student references and fictional marks, never published results or drafts. Hide sample hides the preview. Remove stored sample deletes only the saved examples. Additional sample uploads are session-only. Keep SAMPLE - sheet labels intact. Use a fresh blank template when entering genuine results.

## Parent test

Build separately with `npx vite build --mode demo --base=/parent-test/ --outDir dist-trial`. Copy only its assets directory and index.html into dist/parent-test after building the live site. Replace the config.js script in that test HTML with a meta Content-Security-Policy restricting connect-src to 'none' and form-action to 'none'. Keep the live configuration and entry points unchanged.

At /parent-test/ choose Fill demo credentials and Sign in. Check Anu (3 A, 85%, Nature walk), then Kavin (7 B, 80%, Science exhibition). Sign out or reload to reset. This simulation has no school authentication or real records. Verify actual family authentication separately using a school-issued private slip.
