# School–Parent Academic Connect

A mobile-first academic progress portal for families and a school administration preview. Phase 1 contains a bilingual UI and synthetic data only.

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

Use the **Fill demo credentials** button to populate the sample fields. These are intentionally public fictional credentials; there is no server authentication. A page reload clears the demo session. English/Tamil selection persists while navigating, not after reload.

## Verify

```bash
npm run test
npm run build
```

GitHub Actions runs both on pull requests targeting main and pushes to the foundation branch. Production build output is in dist.

## Scope and safety

- React, Vite, TypeScript, Tailwind CSS, React Router, Vitest and React Testing Library.
- Two demo login routes and role-specific previews; no teacher workspace.
- Client-side route guards are UX only, **not** a security boundary.
- All student, assessment and school data are synthetic. Do not enter real information or deploy this demo as a real school portal.
- Supabase authentication, tenant isolation, data management and Excel imports are future phases. No service has been provisioned, no deployment, and no paid service is required to run locally.

See [MVP scope](docs/MVP_SCOPE.md) and [implementation plan](docs/IMPLEMENTATION_PLAN.md).
