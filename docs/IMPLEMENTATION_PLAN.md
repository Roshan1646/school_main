# Implementation Plan — Test-Driven MVP

**Target:** initial free-tier pilot. No teacher portal.

## Build order

### 1. Repository / CI foundation
- Initialize React + Vite + TypeScript, Tailwind and Vitest.
- Add lint/typecheck, unit-test and build scripts.
- Add GitHub Actions to run checks on pull requests.
- Test: render a basic application shell and verify it shows the product title.
- Verify: `npm ci && npm run test && npm run build`.

### 2. Supabase security and schema
- Create migrations for schools, memberships, academic years, classes, subjects, students, enrollments, parent-student links, exams, subject maxima, marks, import batches and audit logs.
- Implement RLS based on authenticated user, tenant membership and parent-student links.
- Write pgTAP authorization tests **before** implementing policies: cross-school denial, non-parent denial, unpublished records denial.
- Verify locally with Supabase CLI and `supabase test db`.

### 3. Admin setup
- Build school setup and student/parent mappings.
- Verify create/read validations and unauthorized access in integration tests.

### 4. Assessments and Excel import
- Write failing tests for invalid marks, unknown IDs, duplicate records, absent vs zero, malformed uploads and failed/partial transactions.
- Implement configurable assessments, templates, staged imports, preview, atomic confirmation, audit trails.
- Never publish automatically.

### 5. Academic analytics
- Write failing unit tests for weighted total/maximum percentage, per-subject percentage, deltas in percentage points, zero/missing data and non-comparable assessments.
- Implement pure calculation functions and typed view models.
- Verify with `npm run test`.

### 6. Parent portal
- Write access-control tests and Playwright mobile tests for login, linked-child switcher, published results, empty states and bilingual UI.
- Implement responsive dashboard and in-app publication notifications.
- Verify with `npx playwright test`.

### 7. Pilot deployment
- Configure Cloudflare Pages and Supabase free services.
- Use fake data in development; import real school data only after approved privacy/consent and access setup.
- Verify auth, RLS, data backup/recovery, performance, and admin/parent UAT.
- Record actual test outputs; do not claim a test passed until executed.

## RED → GREEN → REFACTOR per task
1. Write an observable failing test and run it.
2. Implement the minimum behavior.
3. Rerun the focused test until passing.
4. Refactor with tests green.
5. Run appropriate integration and security checks.
6. Open a PR into `main` for review.

## Suggested folder layout
```text
src/
  app/
  features/admin/
  features/parent/
  features/academics/
  features/imports/
  lib/
  locales/
supabase/migrations/
supabase/tests/
tests/e2e/
docs/
.github/workflows/
```

## Dependencies / risks
- School's grading and Excel samples are needed before the import schema is finalized.
- Supabase/Cloudflare accounts are required only at deployment/integration time.
- Free-tier usage and available backups must be checked before real student data is hosted.
- Keep `main` stable and never commit secrets.
