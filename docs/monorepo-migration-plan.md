# Killobyte Monorepo Migration Plan

This plan explains how to convert the current Killobyte frontend repository into a monorepo without changing product behavior. It is written for someone new to monorepos and favors small, reversible steps over a large one-time rewrite.

The recommended first milestone is an npm workspace containing the existing Next.js application at `apps/web`, shared tooling packages, and Turborepo for coordinated tasks. The separate Express backend can later move into `apps/api` after the frontend-only structure is stable.

No application code or configuration has been changed as part of this planning document.

## 1. What a monorepo is

A monorepo is one Git repository that contains multiple applications and packages.

For Killobyte:

- An **application** is something that can run or be deployed, such as the Next.js website or Express API.
- A **package** is reusable code or configuration consumed by an application, such as API contracts, TypeScript settings, or UI components.
- A **workspace** is a package or app registered with the package manager through its own `package.json`.
- A **task runner** understands relationships between workspaces and runs commands such as build, lint, and type-check in the correct order.

The main benefit is not merely putting code into more folders. The benefit is having explicit ownership and dependency boundaries while keeping related applications, types, and tooling versioned together.

## 2. Current repository assessment

The repository is currently one Next.js application:

| Area | Current state |
| --- | --- |
| Framework | Next.js 16.4.6 App Router with React 19.3.0 |
| Package manager | npm with one `package-lock.json` |
| Application folders | `app`, `components`, `lib`, and `public` at the repository root |
| Import alias | `@/*` resolves from the current application root |
| Styling | Tailwind CSS 4, `app/globals.css`, and `app/shadcn.css` |
| API integration | Next.js route handlers proxy to a separate Express service through `DRIVE_BACKEND_URL` |
| Shared types | Drive API types are currently in `lib/drive-types.ts` |
| Checks | `npm run lint` and `npm run build` both pass as of 23 November 2026 |
| Automated tests | No test script or test framework is currently configured |

The build currently exposes these important routes:

- Public and workspace pages: `/`, `/connect`, `/dashboard`, `/gallery`, `/drive-job`, `/compressor`, `/compressor/running`, and `/activity`.
- Proxy endpoints: `/api/drive`, `/api/drive/connect`, `/api/drive/health`, `/api/drive/images`, `/api/drive/images/optimize`, and `/api/drive/status`.

These checks and routes form the migration baseline. A phase is not complete if it breaks them.

## 3. Recommended tools and why

### npm workspaces

Keep npm because the project already uses npm and has a working npm lockfile. npm workspaces provide the actual monorepo package linking. They allow one root install to link local packages without manually using `npm link`.

Changing to pnpm or Yarn during the same migration would add a second unrelated change. A package-manager change can be considered later if there is a measured reason for it.

### Turborepo

Use Turborepo as the task runner, not as the package manager. npm will install and link packages; Turborepo will coordinate tasks such as `dev`, `lint`, `typecheck`, and `build` according to package dependencies.

Turborepo is appropriate here because it:

- Works on top of npm workspaces.
- Understands the workspace dependency graph.
- Can run independent tasks in parallel.
- Can cache deterministic task outputs.
- Leaves each application and package with ordinary npm scripts that can still be run directly.

Start with local caching only. Remote caching is useful for a team or CI later, but is not needed to complete the migration.

### TypeScript project configuration

Keep TypeScript configuration close to each workspace, with shared base settings in a configuration package. The Next.js app must retain its Next.js TypeScript plugin and generated `.next` type paths.

Do not introduce TypeScript project references in the first migration. They can help very large repositories, but they add build-mode and output complexity that this repository does not yet need.

## 4. Target architecture

The target should grow in two milestones.

### Milestone A: frontend-first monorepo

```text
killobyte/
├─ apps/
│  └─ web/                         # Existing Next.js application
│     ├─ app/
│     ├─ components/
│     ├─ lib/
│     ├─ public/
│     ├─ .env.example
│     ├─ components.json
│     ├─ eslint.config.mjs
│     ├─ next.config.ts
│     ├─ package.json
│     └─ tsconfig.json
├─ packages/
│  ├─ eslint-config/               # Shared lint configuration
│  ├─ typescript-config/           # Shared TypeScript base configurations
│  └─ drive-contracts/             # Shared Drive request/response types
├─ docs/
├─ AGENTS.md
├─ package.json                    # Workspace root and repository scripts
├─ package-lock.json               # The only lockfile
├─ turbo.json
└─ .gitignore
```

The existing application should first move into `apps/web` intact. Shared packages should be added only after the moved app passes all checks.

### Milestone B: full product monorepo

```text
killobyte/
├─ apps/
│  ├─ web/                         # Next.js frontend and browser-facing proxy routes
│  └─ api/                         # Existing Express Google Drive service
├─ packages/
│  ├─ eslint-config/
│  ├─ typescript-config/
│  ├─ drive-contracts/             # Types used by both web and API
│  └─ ui/                          # Only components genuinely reused by multiple apps
└─ ...root files
```

`apps/api` is a later milestone because the Express source is currently outside this repository. Its Git history, secrets, environment variables, deployment, and runtime assumptions must be audited before it is moved.

## 5. Package responsibilities

| Workspace | Responsibility | Must not contain |
| --- | --- | --- |
| `@killobyte/web` | Next.js routes, layouts, page-specific UI, browser state, route handlers, and frontend environment access | Express server implementation |
| `@killobyte/api` | Express server, Google OAuth, Drive integration, and server-only jobs | React pages or Next.js routing |
| `@killobyte/drive-contracts` | Framework-neutral Drive request, response, and error types; later, runtime schemas if needed | React components, environment access, fetch calls, or app routing |
| `@killobyte/ui` | Reusable presentation components with a documented public export surface | Pages, product workflows, API clients, or application-specific data fetching |
| `@killobyte/eslint-config` | Shared lint rules | Application source code |
| `@killobyte/typescript-config` | Shared compiler defaults | Application source code |

Do not create vague packages such as `common`, `misc`, or a large catch-all `shared`. Names should describe a stable responsibility.

## 6. Dependency rules

Use these rules to keep the monorepo understandable:

1. Applications may import packages.
2. Packages must never import from an application.
3. One application must never import files directly from another application.
4. Workspace imports must use package names such as `@killobyte/drive-contracts`, not paths such as `../../../packages/drive-contracts/src`.
5. Each workspace declares the external dependencies it directly uses, even if npm happens to hoist those dependencies to the root `node_modules` folder.
6. The repository has one package manager and one root lockfile.
7. Public package exports are deliberate. Internal files are not treated as public APIs.
8. Server-only modules must not leak into browser-compatible packages.
9. React and Next.js versions must remain aligned across workspaces that use them.

The intended dependency direction is:

```text
apps/web ──────────────┐
                      ├──> packages/drive-contracts
apps/api ──────────────┘

apps/web ─────────────────> packages/ui

apps and packages ────────> packages/eslint-config
apps and packages ────────> packages/typescript-config
```

## 7. What should and should not be extracted

### Good first extraction

`lib/drive-types.ts` is the best first runtime-domain package candidate because it contains pure TypeScript data contracts and does not depend on Next.js, React, environment variables, or the browser.

It should become `@killobyte/drive-contracts` after the workspace move is stable. The frontend and eventual Express app can then depend on the same definitions.

### Keep inside the web app initially

- `lib/drive-backend.ts` belongs in `apps/web` because it reads the web application's environment and returns web route responses.
- `lib/use-split-position.ts` is currently a frontend hook used only by this app.
- Landing, gallery, dashboard, compressor, activity, authentication, and workspace components are product-specific and currently have one consumer.
- `app/globals.css` and `app/shadcn.css` should remain in `apps/web/app` during the migration.

The repository instructions make `app/globals.css` the UI design-system source of truth. Moving it or redesigning it is not part of a structural monorepo migration.

### Delay `packages/ui`

Do not extract all components merely because a `packages/ui` folder is common in monorepos. Create it only when a second application or another real consumer needs the same components.

When that need exists, begin with small presentation primitives. Do not start with entire pages or feature workflows. Components using `next/link`, `next/image`, or `next/navigation` require deliberate Next.js coupling and should not be described as framework-neutral.

## 8. Phased implementation plan

Each phase should be a separate pull request or at least a separate reviewable commit. Do not combine feature work with these phases.

### Phase 0: record the baseline and decisions

**Goal:** Make success measurable before moving files.

Actions:

1. Record supported Node and npm versions. Next.js 16.4.6 requires Node.js 20.9 or newer; the current machine uses Node 24.18.0 and npm 11.16.0.
2. Decide and document the workspace package scope: `@killobyte/*`.
3. Confirm npm remains the package manager for this migration.
4. Record the existing page and API route list.
5. Run and save the results of lint and production build.
6. Manually smoke-test the main pages and the Drive connection flow with the Express service running.
7. Confirm the current deployment target and build settings before moving the app directory.

Exit criteria:

- `npm run lint` passes.
- `npm run build` passes.
- The existing route list and manual smoke-test checklist are recorded.
- Deployment ownership and environment variables are known.

### Phase 1: create the workspace shell and move the app

**Goal:** Change repository structure without changing behavior or extracting shared code.

Actions:

1. Convert the root `package.json` into a private workspace root.
2. Register `apps/*` and `packages/*` as npm workspaces.
3. Move the existing Next.js project to `apps/web` while preserving its internal `app`, `components`, `lib`, and `public` layout.
4. Give the web workspace its own private package manifest named `@killobyte/web`.
5. Move the current runtime and framework dependencies into the web workspace manifest.
6. Keep repository-wide orchestration dependencies at the root only.
7. Keep one root `package-lock.json`, then regenerate it once from the repository root.
8. Keep `AGENTS.md` at the repository root so its instructions continue to apply to every workspace.
9. Update ignore patterns so nested outputs such as `apps/web/.next`, package `dist` folders, nested `node_modules`, coverage, and TypeScript build metadata cannot be committed.
10. Update README paths and commands only after the new structure works.

Important constraints:

- Treat the move as a filesystem change, not an opportunity to rename components or rewrite imports.
- Keep the `@/*` alias local to `apps/web`; it should continue to mean the web application root.
- Preserve `components.json` paths relative to `apps/web`.
- Preserve the existing global CSS files and design tokens byte-for-byte in this phase.
- Keep `.env.local` uncommitted and place `.env.example` with the app that consumes it.

Exit criteria:

- A root install succeeds from a clean checkout.
- The web app starts from both its workspace command and the root convenience command.
- Lint and production build pass.
- The built route list matches the baseline.
- No second lockfile exists.

Rollback:

- Revert only the structural commit. Because no feature refactor is mixed into it, the old root app layout should be restored cleanly.

### Phase 2: add repository task orchestration

**Goal:** Provide one reliable command surface for all workspaces.

Actions:

1. Install Turborepo as a root development dependency.
2. Add a root `turbo.json` defining `dev`, `lint`, `typecheck`, `test`, and `build` tasks.
3. Configure `build` to run dependency builds first.
4. Cache build outputs, excluding disposable Next.js cache data when appropriate.
5. Mark `dev` as persistent and non-cacheable.
6. Add an explicit `typecheck` script to the web app instead of relying only on `next build`.
7. Keep workspace scripts runnable directly so Turborepo is orchestration, not a lock-in point.
8. Include relevant environment inputs, especially `DRIVE_BACKEND_URL`, in task hashing only where they affect deterministic output.

Recommended root command meanings:

| Root command | Meaning |
| --- | --- |
| `npm run dev` | Start development tasks for the intended app or apps |
| `npm run lint` | Lint every workspace that defines lint |
| `npm run typecheck` | Type-check all TypeScript workspaces |
| `npm run test` | Run tests when they are added |
| `npm run build` | Build packages before dependent applications |
| `npm run check` | Run the complete non-development quality gate |

Exit criteria:

- The root commands operate on the expected workspaces.
- Running the same build twice demonstrates a local cache hit where safe.
- Development tasks remain interactive and are never cached.
- A clean, uncached build still succeeds.

### Phase 3: centralize shared tooling configuration

**Goal:** Remove configuration duplication without touching application behavior.

Actions:

1. Create `@killobyte/typescript-config` with a strict base configuration and a Next.js-specific extension.
2. Make `apps/web/tsconfig.json` extend the shared Next.js configuration while retaining app-specific paths, Next.js plugin settings, and generated type includes.
3. Create `@killobyte/eslint-config` with reusable base, React, and Next.js exports as needed.
4. Point the web app's flat ESLint configuration at the shared package.
5. Set the Next.js ESLint `rootDir` when required so the plugin resolves `apps/web` correctly in the monorepo.
6. Keep framework-specific configuration out of framework-neutral packages.

Exit criteria:

- Editors still use the workspace TypeScript version and Next.js plugin.
- Lint output is unchanged or intentionally documented.
- Type checking and the production build pass.

### Phase 4: extract Drive contracts

**Goal:** Establish the first genuinely reusable code package.

Actions:

1. Create a private `@killobyte/drive-contracts` workspace.
2. Move only the pure Drive data types from `apps/web/lib/drive-types.ts` into its public exports.
3. Add the package as a declared dependency of `@killobyte/web`.
4. Replace web imports with the package name.
5. Keep the package free of React, Next.js, Express, fetch, and environment access.
6. Decide later whether runtime validation is needed. TypeScript types alone do not validate real HTTP responses.

For the initial type-only package, prefer the simplest internal package strategy. Next.js 16 with Turbopack automatically transpiles workspace packages. Do not add `transpilePackages` by habit; add it only if a documented build mode or package output requires it.

Exit criteria:

- No web file reaches into the package through a relative filesystem path.
- Type checking, lint, and build pass.
- The Drive connection and image job flows behave as before.

### Phase 5: add tests before further extraction

**Goal:** Protect package boundaries and product behavior as the repository grows.

Actions:

1. Add unit tests for pure contract helpers or validators when they exist.
2. Add tests for backend URL construction and proxy error handling.
3. Add a small browser smoke suite for critical pages and the connect flow.
4. Ensure each workspace owns its own test script and the root task runner coordinates them.
5. Define which tests run on every pull request and which slower tests run separately.

Minimum useful checks:

- The landing page loads.
- The workspace layout loads.
- The connect page handles connected, disconnected, and backend-unavailable states.
- Proxy routes preserve expected status codes and JSON bodies.
- The image list and optimize workflows handle success and failure contracts.

Exit criteria:

- Root `test` behavior is defined even for workspaces without tests.
- Critical flows have automated coverage before more business logic is moved.

### Phase 6: bring the Express service into `apps/api`

**Goal:** Turn the frontend workspace repository into a full product monorepo.

Prerequisites:

- Obtain and audit the current Express repository.
- Decide how to preserve its Git history if history matters.
- Inventory environment variables, OAuth redirect URIs, credentials, local ports, file-system assumptions, deployment commands, and scheduled jobs.
- Remove secrets and generated artifacts before importing it.

Actions:

1. Move the Express service into `apps/api` as an independent workspace.
2. Keep its runtime dependencies in `apps/api/package.json`.
3. Add `@killobyte/drive-contracts` as a dependency and replace duplicated API types.
4. Add `dev`, `lint`, `typecheck`, `test`, `build`, and `start` scripts suitable for the API.
5. Configure the root development task to run web and API together.
6. Make ports explicit and document them. Avoid relying on conflicting defaults already noted in `.env.example`.
7. Re-verify Google OAuth callback and frontend return URLs for local and deployed environments.

Do not merge the Next.js proxy layer and Express service merely because they share a repository. They have different responsibilities and deployment boundaries.

Exit criteria:

- One root install prepares both applications.
- One root development command starts both applications.
- Each application can still build and deploy independently.
- OAuth, Drive listing, and optimization work end to end.
- No secret is committed.

### Phase 7: extract UI only when reuse exists

**Goal:** Share stable presentation primitives, not application features.

Actions:

1. Identify components with at least two real consumers.
2. Extract the smallest stable primitives first.
3. Define a narrow public export list.
4. Declare React as a peer dependency for reusable React libraries and avoid bundling a second React copy.
5. Document whether a component is Next.js-specific.
6. Keep `apps/web/app/globals.css` as the design-system source of truth unless a separate global design-system change is explicitly approved.

Exit criteria:

- Extracted components have more than one consumer or a clear near-term owner-approved use.
- The web app does not suffer style, font, Server Component, or Client Component regressions.
- No page or product workflow has been disguised as a generic UI primitive.

### Phase 8: update CI and deployment

**Goal:** Make repository checks and deployments monorepo-aware.

Actions:

1. Run install once at the repository root using the committed lockfile.
2. Run lint, type-check, tests, and build through the root task runner.
3. Cache npm downloads and safe Turborepo outputs in CI.
4. Configure each deployment with the correct app root and build command.
5. Keep web and API deployments independent unless the infrastructure explicitly requires a combined artifact.
6. If the Next.js app is self-hosted with standalone output, review `outputFileTracingRoot`. By default, tracing starts from the Next.js project directory and may omit runtime files outside `apps/web`.
7. If deploying on Vercel or another monorepo-aware platform, verify its root-directory and affected-project settings rather than assuming old single-app settings still apply.
8. Add remote caching only after local and CI task inputs are correct, especially environment-variable inputs.

Exit criteria:

- A clean CI run succeeds without developer machine state.
- A web-only change does not unnecessarily deploy the API, and vice versa.
- Production runtime artifacts contain all required workspace files.
- Preview and production environment variables are assigned to the correct app.

## 9. Next.js 16 details that matter

The installed Next.js 16.4.6 documentation establishes several important points for this migration:

- Next.js requires Node.js 20.9 or newer.
- Turbopack is the default development and production bundler.
- Turbopack automatically transpiles npm, pnpm, and Yarn workspace packages. `transpilePackages` is not automatically required for ordinary workspace source.
- `next build` performs TypeScript checking but does not run ESLint in Next.js 16. Lint must remain an explicit task.
- Next.js generates application-specific types beneath the app's `.next` directory, so the web workspace must retain the corresponding TypeScript includes.
- For standalone or traced deployments, files outside the Next.js project directory may require `outputFileTracingRoot` or narrowly scoped tracing includes.
- In a monorepo, the Next.js ESLint plugin can be given the web application `rootDir`.

Before implementation, re-read the guides bundled with the installed package because the repository explicitly requires version-matched documentation:

- `node_modules/next/dist/docs/01-app/01-getting-started/01-installation.md`
- `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/transpilePackages.md`
- `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`
- `node_modules/next/dist/docs/01-app/03-api-reference/05-config/02-typescript.md`
- `node_modules/next/dist/docs/01-app/03-api-reference/05-config/03-eslint.md`

## 10. Environment-variable strategy

Environment ownership should follow the consuming application:

- `apps/web/.env.example` documents web and proxy variables such as `DRIVE_BACKEND_URL`.
- `apps/api/.env.example` should document Google OAuth credentials, API port, redirect URLs, and API-only settings without real secret values.
- Local `.env*` files remain ignored.
- Root environment files should be avoided unless a value genuinely controls repository-wide tooling.
- Browser-exposed variables must be clearly distinguished from server-only variables.
- Turborepo task inputs must declare variables that change deterministic build output; secrets that merely pass through at runtime should not be carelessly added to cache keys or logs.

The current default URL and the `.env.example` comments should be reconciled during implementation: `lib/drive-backend.ts` currently falls back to port 3001, while `.env.example` documents port 5001. The migration should preserve known working behavior first, then resolve that inconsistency in a separate, explicit change.

## 11. Git and review strategy

Use a sequence that makes Git history and rollback easy:

1. Baseline documentation commit.
2. Pure move to `apps/web` plus workspace manifests.
3. Turborepo task configuration.
4. Shared TypeScript and ESLint configuration.
5. Drive contracts extraction.
6. Test additions.
7. Express API import.
8. Optional UI extraction.
9. CI and deployment optimization.

For the pure move, use Git-aware moves where practical and avoid formatting files at the same time. Reviewers should be able to distinguish file relocation from content changes.

## 12. Validation checklist for every phase

### Repository integrity

- Only one root lockfile exists.
- A clean root install succeeds.
- Every workspace has a unique package name and its own manifest.
- Dependencies are declared by the workspace that uses them.
- No app-to-app or package-to-app imports exist.
- Generated output and local environment files remain ignored.

### Web application

- Lint passes.
- Type checking passes.
- Production build passes.
- The built route list matches expectations.
- Global styles, Manrope typography, white background, and design-system tokens are unchanged.
- Static assets and fonts resolve.
- Client and Server Component boundaries still work.

### Integration

- The connect page can read status.
- OAuth starts and returns to the expected frontend route.
- Image listing works.
- Optimization requests work.
- Backend downtime returns the expected 502 JSON response.
- Local and deployed environment values point to the intended API.

### Operations

- CI runs from the repository root.
- Web and API can build independently.
- Deployment roots and commands are explicit.
- Cache inputs include relevant source, lockfile, configuration, and build-affecting environment values.

## 13. Risks and mitigations

| Risk | Likely symptom | Mitigation |
| --- | --- | --- |
| Moving and refactoring together | Large review with hard-to-find regressions | Make the app move a behavior-preserving phase |
| Incorrect import alias after move | `@/...` modules fail to resolve | Keep the app-local `tsconfig.json` and alias rooted at `apps/web` |
| Hidden dependency hoisting | A workspace works locally but fails in isolation or CI | Declare every direct dependency in the consuming workspace |
| Nested Next output committed | `apps/web/.next` appears in Git | Update ignore rules for nested workspace outputs |
| Over-extracted UI | Generic package depends on app routes and data | Wait for a second consumer and extract only presentation primitives |
| Duplicate React installation | Hook errors or inconsistent rendering | Align versions and use peer dependencies for reusable UI packages |
| Missing production files | Standalone deployment starts but crashes | Review output tracing from the monorepo root when self-hosting |
| Incorrect cache hit | Build reuses output for the wrong environment | Declare build-affecting environment inputs and audit cache rules |
| OAuth regression | Callback or return URL fails after API move | Inventory and test every local, preview, and production redirect URI |
| Secret leakage | Credentials appear in Git or logs | Audit before importing the API and commit only examples |
| Too many packages too early | Navigation and maintenance become harder | Create packages only around stable ownership or real reuse |

## 14. Actions to avoid

- Do not switch package manager during the structural migration.
- Do not create a package for every folder.
- Do not move all components into `packages/ui` on day one.
- Do not move `app/globals.css` as part of this work.
- Do not place all dependencies in the root manifest.
- Do not rely on npm hoisting as a dependency declaration strategy.
- Do not allow direct imports across workspace folders.
- Do not add `transpilePackages` without a demonstrated need.
- Do not enable remote caching before task inputs and environment behavior are understood.
- Do not combine the Express import with the initial Next.js move.
- Do not introduce product features while migration checks are being established.

## 15. Suggested schedule

These are planning estimates, not commitments. They assume one developer familiar with the application but new to monorepos.

| Work | Estimated focused time |
| --- | --- |
| Baseline and decision record | Half day |
| Workspace shell and `apps/web` move | Half to one day |
| Turborepo tasks and root commands | Half day |
| Shared lint and TypeScript configuration | Half to one day |
| Drive contracts extraction | Half day |
| Initial automated test safety net | One to two days |
| Express API audit and import | One to three days, depending on its current state |
| CI and deployment update | Half to two days, depending on hosting |

The frontend-first monorepo should therefore be a small, staged project rather than a rewrite. The full product monorepo will take longer because OAuth, secrets, and deployment need careful verification.

## 16. Definition of done

The monorepo migration is complete when:

1. The repository uses npm workspaces with one lockfile.
2. The Next.js application lives at `apps/web` and behaves exactly as before.
3. Root commands consistently run development, lint, type checking, tests, and builds.
4. Workspace dependencies and boundaries are explicit.
5. Shared Drive contracts are consumed through a package API.
6. The global design system remains unchanged.
7. CI installs and checks the repository from the root.
8. Each application has an independent deployment path.
9. If the Express service is in scope, it lives at `apps/api`, shares contracts safely, and passes end-to-end OAuth and Drive tests.
10. README onboarding lets a new developer clone, install, run, test, build, and understand the repository without undocumented steps.

## 17. Official references

- [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces/)
- [Turborepo repository structure](https://turborepo.com/docs/crafting-your-repository/structuring-a-repository)
- [Turborepo task configuration](https://turborepo.com/docs/crafting-your-repository/configuring-tasks)
- [Next.js `transpilePackages`](https://nextjs.org/docs/app/api-reference/config/next-config-js/transpilePackages)
- [Next.js output and monorepo file tracing](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)
- [Next.js TypeScript configuration](https://nextjs.org/docs/app/api-reference/config/typescript)
- [Next.js ESLint configuration](https://nextjs.org/docs/app/api-reference/config/eslint)

## 18. Recommended starting decision

Approve only Milestones A, Phases 0 through 4, for the first implementation cycle:

1. Preserve npm and the root lockfile.
2. Move the current app intact to `apps/web`.
3. Add Turborepo for tasks.
4. Centralize tooling configuration.
5. Extract only `drive-contracts`.
6. Stop, review developer experience and deployment, and then decide whether importing the Express API is the next priority.

This creates a real monorepo with useful boundaries while keeping the migration small enough to understand and reverse.
