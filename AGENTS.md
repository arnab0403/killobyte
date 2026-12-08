<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI design system

<!-- This repository is a monorepo: the web app and its global styles live in apps/web. -->

- Every page and component must follow the design system defined in `apps/web/app/globals.css`.
- Reuse the global color tokens, typography, spacing, radii, and shared component classes instead of introducing conflicting one-off styles.
- Do not edit `apps/web/app/globals.css`. Treat it as the source of truth for the entire UI unless the user explicitly asks for a global design-system change.
- Keep the application background white and preserve the established Manrope typography and light color palette.

## Component readability

- Every component must be easy to read and understand at a glance.
- Keep components focused on one responsibility and extract complex or repeated UI into clearly named components.
- Use descriptive names for components, functions, variables, props, and state. Avoid unclear abbreviations.
- Prefer straightforward control flow and small helper functions over deeply nested or overly clever code.
- Keep related logic together and organize files consistently.

## Function comments

- Add a concise comment immediately above every function, component, hook, callback, event handler, utility, and API handler.
- Each comment must explain what the function is used for or why it exists, not merely repeat its name or implementation.
- Keep comments accurate whenever behavior changes, and remove comments that no longer describe the code.

## Application flow and file organization

- Keep the signed-in journey in this order: Google sign-in, Google Drive connection (requested automatically right after sign-in when Drive is not connected), image selection, optimization, and results. Users who skip or fail the Drive step land on the dashboard, which must always offer a clear Connect Drive action.
- Protect workspace pages and show a clear reconnect action when Drive access is unavailable.
- Put frontend requests to application APIs in `apps/web/lib/api/`. Components should call those functions instead of constructing API requests themselves.
- Organize backend features by module. Each module should keep HTTP routing and validation in its controller, business rules in its service, and database or external-service access in its repository.
- Keep every frontend component file at or below 300 lines. Split large components into focused files before adding more behavior.
- Comment every new or changed route handler, component, hook, callback, and function immediately above its declaration, explaining its purpose.

## Incremental delivery

- Complete the requested work in reviewable steps. After each step, run the relevant typecheck, lint, build, or focused tests and fix any failure before proceeding.
- Leave changes unstaged and uncommitted unless the user explicitly requests staging or a commit. When committing, stage only files belonging to the requested change, use the repository's configured user name and email, and preserve unrelated worktree changes.
