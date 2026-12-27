# ExamFlex Admin: working rules

Staff-only admin console (Next.js 16 App Router, React 19, TypeScript, Ant Design, Tailwind, Vitest). It talks to `examflex-api` through the same-origin proxy `/api/ezprep`. This is a **stable, production app: the top priority is zero regressions.** See [README.md](README.md) for the stack and routes.

## Priorities (in order)

1. Do not break existing behaviour, routes, URLs, query params or API contracts.
2. Correctness and type safety.
3. Tests for everything you add or change.
4. Consistency with the surrounding code.

## Change discipline (zero regressions)

- Read the file and its neighbours (and its existing test) before editing. Match what is already there.
- Make the smallest change that solves the task. No drive-by refactors, renames, reformatting or dependency changes unless asked.
- Extend shared components (`app/admin/_components/*`, `app/components/*`) in a backwards-compatible way: new props must be optional with defaults that preserve current behaviour. Before changing a shared component, grep for all its usages and confirm each still works.
- API contracts live in the backend. Admin changes must work against the current API; additive, optional params only. If an API change is needed, say so and make it backwards compatible (the API is in `../examflex-api`).
- Preserve URL/query-string behaviour (filters, pagination, return-from-edit links). If you add a filter param, add it to the list/href helpers too (see `app/admin/questions/questions-list-href.ts`).
- Never remove or weaken an existing test to make a change pass. If an existing test must change, explain why in your reply.
- If you are unsure whether something is used elsewhere, search for it. Don't guess.

## TypeScript

- `strict` is on. Keep it that way.
- **No `any`**: not in annotations, `as any`, `<any>`, generics defaults, or `// @ts-ignore` / `@ts-expect-error` without a one-line justification. Use real types, generics, `unknown` plus narrowing, `Record<K, V>`, or utility types.
- Prefer type imports from `@/app/services/ezprep-api` over redefining shapes. Don't duplicate API types locally.
- Type all function parameters and return values at module boundaries; let inference handle locals.
- Avoid non-null assertions (`!`) in app code; narrow instead. Don't silence the compiler with casts to make an error disappear.
- Handle `null` / `undefined` explicitly (API fields are often optional).

## React / Next.js

- Add `"use client"` only where needed. Anything using `useSearchParams` must sit inside a `Suspense` boundary (follow existing pages).
- Fetch through the service layer in `app/services/ezprep-api/*`; do not call `fetch` directly from components.
- Guard against stale async responses (request ids / refs) when a dependent filter or select can change mid-request, as existing pages do.
- Dependent selects (subject → chapter → tags) must reset downstream values when an upstream value changes, and be disabled with a hint until the parent is chosen.
- Surface errors with `message.error(formatEzPrepError(error, "..."))`. Never swallow errors silently.
- Don't leave `console.log` or commented-out code behind.

## UI, naming and responsiveness

- UI says **Chapter**; the backend field is `topic` / `topicId`. Use `ChapterUi` from `app/lib/chapter-ui.ts` for chapter copy. Don't invent new strings for it.
- Use the console list primitives (`ListToolbar`, `FilterSelect`, `DependentFilter`, ...) and the `console-*` Tailwind tokens for list pages. Don't introduce one-off styling.
- Every UI change must work from phone width up: no horizontal overflow of the page, controls stack sensibly, tables scroll inside their container. Check Tailwind breakpoints (`sm`, `md`, `lg`, `xl`) for each new layout.
- Keep accessibility: labels or `aria-label` on controls, visible focus, no information carried by colour alone.
- **Naming:** new identifiers, docs and copy use ExamFlex / `examflex`. Do not add new `EzPrep` / `ezprep` names. Existing legacy names (`app/services/ezprep-api`, `/api/ezprep`, `EZPREP_API_*`, `ezprep_admin_session`) are intentional; match them only when extending an existing contract.

## Testing (required, aim for maximum coverage)

Every change that touches behaviour ships with tests in the same change. This applies to features, bug fixes and refactors alike.

- Tests live next to the code: `page.tsx` → `page.test.tsx`, `foo.ts` → `foo.test.ts`. Extend the existing test file before creating a new one.
- Cover, for all new or changed code: the happy path, every branch (enabled/disabled, empty, loading, error), edge cases (empty strings, `null`/`undefined`, stale URL params), and the API-call arguments (assert exactly what is sent to the service layer).
- For a bug fix, first write a test that fails without the fix.
- For service-layer functions, assert the endpoint and the exact `searchParams` / body.
- For URL-driven UI, assert the URL produced by `router.replace` / `push` and how the page reacts to a URL on load.
- Aim for 100% of the lines and branches you add or modify. Check with `npx vitest run --coverage --coverage.include=<file>` for just the touched files (don't run whole-repo coverage unless asked).
- Tests must be deterministic: no real network, no real timers without fake timers, no order dependence. Mock `@/app/services/ezprep-api` the way neighbouring tests do.
- No `any` in tests either. Type mocks with `vi.mocked(...)`, `Partial<T>` or a narrow `as unknown as T` cast on the smallest possible expression.
- Don't test implementation details (internal state names, CSS class names beyond what antd exposes for state). Prefer roles, labels and visible text.

## Verification (run only what the change needs)

Don't run the whole pipeline on every task; the maintainer runs lint, the full test suite and the build before releasing. Do run the checks that match your change, and report honestly what you ran and what you didn't:

- `npx tsc --noEmit`: after any TypeScript change.
- `npx vitest run <paths>`: the tests for files you touched and their direct dependants.
- `npx eslint <paths>`: on touched files if you changed lint-relevant code.
- Skip `npm run build` and the full test suite unless asked, or unless you changed shared infrastructure (config, `proxy.ts`, layout, shared components used app-wide). In that case, run the full `npm test`.

If you could not run something, or a test fails, say so plainly with the output. Never claim something works without having verified it.

## Security and data

- Never commit secrets, `.env*`, tokens or cookies. Don't log them.
- Admin auth is the JWT cookie checked in `proxy.ts`. Don't weaken route protection or role checks.
- Don't render untrusted HTML without the existing sanitising/markdown helpers.
- Treat all API data as untrusted: don't assume fields are present.

## Git

- Don't commit, push, or open PRs unless asked. Never force-push or rewrite history.
- Keep changes scoped to the request; mention anything out of scope that you noticed instead of fixing it silently.
