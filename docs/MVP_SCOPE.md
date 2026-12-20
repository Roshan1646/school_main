# School Parent Connect — MVP Scope

## Problem
Parents currently learn about their children's academic progress mainly when report cards are distributed. The MVP enables them to view published assessment marks, trends, and understandable subject-level insights throughout the academic year.

## Users
- School administrator: creates school/class/student/parent records, configures assessments, imports Excel, validates and publishes results.
- Parent: signs in and views published records of only their linked children.
- Teachers: continue using Excel offline; no teacher workspace in MVP.

## Constraints
- Free services only for pilot, subject to provider limits.
- React + TypeScript + Vite frontend; Supabase Auth + PostgreSQL backend; Cloudflare Pages hosting.
- Mobile-first, English and Tamil.
- Initially one school, architecture must accommodate multiple school tenants.
- No actual children's personal data in source control or demo fixtures.

## Core workflows
1. Admin sets up academic year, classes, subjects, students, parent mappings.
2. Admin configures exam, max scores and assessment dates.
3. Admin downloads template, uploads completed Excel and reviews row-level validation errors.
4. Admin confirms import as draft, then explicitly publishes results.
5. Parent signs in, chooses a linked child, and sees published grades and subject trends.

## Essential business rules
- Student references must be stable IDs, not names.
- Marks must be finite and within [0, subject-specific maximum].
- Missing marks and absences must be distinguished from zero.
- Comparing assessments requires normalization by configured maximum marks.
- A parent cannot access unrelated students, even by changing API parameters.
- Draft examination results must not appear in parent views.
- School isolation must be enforced in the database with RLS, not just in UI.
- Imports must be repeatable without duplicate academic records, with audit trail and row-level errors.
- No service role credentials in browser code. No real student data in Git.

## Excluded from MVP
Teacher portal; attendance; events; fees; payroll; SMS/WhatsApp; paid AI; native apps.

## Acceptance criteria
- Admin can import, review and publish one assessment successfully.
- Invalid rows cannot silently create records.
- Parents view only published grades for their own linked children.
- Academic percentages and deltas are correct, with safe empty states.
- Admin and parent journeys work on mobile.
- Tamil and English layouts work.
- Security and core calculation tests pass before pilot use.

## Open decisions for school validation
- Grading scheme for standards 1–8, subject-specific maximum marks, and absent/missing semantics.
- Existing Excel sheet columns and whether registration IDs are stable.
- Parent login issuance/recovery and verified guardian onboarding process.
- Required consent, retention, backup/recovery and access audit requirements.
