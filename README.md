# School–Parent Academic Connect

**Online pilot:** See [HANDOVER.md](HANDOVER.md) for the production build and Supabase installation. The demo instructions below apply to npm run dev only.

A mobile-first academic progress portal for families and a school administration preview. The frontend prototype contains a bilingual UI and an in-memory synthetic school dataset.

## Run locally

Requirements: Node.js 22.12+ (CI uses 22), npm.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. The default route is the parent login.

| Workspace | Demo ID | Demo password |
| --- | --- | --- |
| Parent | parent-demo | demo-only |
| School admin | admin-demo | demo-only |

Use the **Fill demo credentials** button to populate the sample fields. These are intentionally public fictional credentials; there is no server authentication. A page reload clears the demo session and resets all demo edits. English/Tamil selection persists while navigating, not after reload.

## Verify

```bash
npm run test
npm run build
```

GitHub Actions runs both on pull requests targeting main and pushes to the foundation branch. Production build output is in dist.

## Scope and safety

- React, Vite, TypeScript, Tailwind CSS, React Router, Vitest and React Testing Library.
- Two demo login routes and role-specific workspaces; no teacher workspace.
- Admin: school overview, student directory, guardian links, school/year/subject setup, assessments, Excel imports and publication, analytics.
- Parent: interactive progress, linked-child switching, printable report cards, publication notifications, children list.
- Excel import accepts a first-sheet XLSX template with up to 1,000 rows / 2 MB; formulas are not evaluated. AB is absent, blank is missing. Imported records replace the same student/assessment only on explicit publish.
- To demonstrate: admin sign in, Import & publish, Load valid sample, Save draft, Publish and Confirm publish, sign out, parent sign in. Changes survive sign-out within the same page session, not a refresh.
- Client-side route guards are UX only, **not** a security boundary.
- All student, assessment and school data are synthetic. Do not enter real information or deploy this demo as a real school portal.
- Supabase authentication, tenant isolation, persistent data management, server-side validation and robust import processing are future phases. The ExcelJS dependency is lazy-loaded; review dependency security and production file limits before pilot use. No service has been provisioned, no deployment, and no paid service is required to run locally.

See [MVP scope](docs/MVP_SCOPE.md) and [implementation plan](docs/IMPLEMENTATION_PLAN.md).
