---
name: amelink
description: >-
  Work on the Amelink Vue 3 frontend for the Inter-Actief student association.
  Use this skill when modifying UI components, adding GraphQL queries, changing
  routing, styling with Tailwind/shadcn, or adjusting i18n/auth. It provides
  the conventions, file patterns, and gotchas specific to this codebase.
license: MIT
metadata:
  author: Pi agent
  primary-interface: edit, write, read, bash tools
---

# Amelink Codebase Guide

Amelink is a Vue 3 + TypeScript SPA that renders content from a GraphQL API
(Amelie) for Inter-Actief, a study association at the University of Twente.

## Quick Orientation

| Layer     | Tech                                      | Key Files                                                               |
| --------- | ----------------------------------------- | ----------------------------------------------------------------------- |
| Framework | Vue 3 (Composition API, `<script setup>`) | `src/main.ts`, `src/App.vue`                                            |
| Build     | Vite 6                                    | `vite.config.ts`                                                        |
| Styles    | Tailwind CSS v4 + shadcn/ui (shadcn-vue)  | `src/components/ui/shadcn/`, `src/styles/tokens.css`, `components.json` |
| Data      | Apollo Client 3 + GraphQL Codegen         | `src/apollo.ts`, `src/queries/queries.gql`, `src/gql/`                  |
| State     | Pinia (4 stores)                          | `src/stores/`                                                           |
| Auth      | OpenID Connect (`oidc-client-ts`, PKCE)   | `src/stores/oidcStore.ts`                                               |
| i18n      | Gettext (`vue3-gettext`)                  | `src/language/*.po`, `src/gettext.ts`                                   |
| Icons     | Lucide Vue                                | `@lucide/vue`                                                           |

## First-Time Setup

1. Make sure Yarn and Node.js are installed.
2. Clone the repository and `cd` into it.
3. Install dependencies:
   ```bash
   yarn install
   ```
4. Generate GraphQL types:
   ```bash
   yarn codegen
   ```
5. Start the dev server:
   ```bash
   yarn dev
   ```
6. Optionally create a `.env.local` file to override variables in `.env` /
   `.env.development`.

## Before You Edit

1. **Generate types**: If you add or change GraphQL operations, run:

   ```bash
   yarn codegen
   ```

   This updates `src/gql/` from `src/queries/queries.gql`.

   > If you get TLS/certificate errors against a self-signed GraphQL server,
   > run: `NODE_TLS_REJECT_UNAUTHORIZED=0 yarn codegen` as a one-off workaround.

2. **Regenerate translations** (if adding new `$gettext(...)` strings):

   ```bash
   yarn gettext:extract && yarn gettext:compile
   ```

   > **Important**: Before pushing a PR that introduces new `$gettext(...)`
   > strings, always run `yarn gettext:extract`. Otherwise those strings won't
   > be picked up for translation (via Weblate). Missing extraction is a
   > common cause of untranslatable UI text.

3. **Type-check**: The project uses `vue-tsc` strictly.
   ```bash
   yarn type-check
   ```

## GraphQL Patterns

**Never** write raw `useQuery` from `@vue/apollo-composable`. Always use the
registry composables in `src/composables/queries.ts`:

```ts
// ✅ Correct
import { useQuery, useQueryAsync, useMutation } from '@/composables/queries'
const { result, loading, refetch } = useQuery('latestNews', { limit: 3 })

// ❌ Wrong
import { useQuery } from '@vue/apollo-composable'
```

Steps for adding a new query:

1. Add the operation to `src/queries/queries.gql`.
2. Run `yarn codegen`.
3. Import the generated document in `src/composables/queries.ts` and register
   it in the `queries` constant.
4. Use via `useQuery('yourKey', { ... })`.

The `queries.ts` file also exports `useQueryAsync` for imperative fetching
(outside `<script setup>` lifecycle) and `useMutation`.

### Pagination

Queries that paginate should expose `limit` and `offset` variables and match
the GraphQL field names in the schema:

```graphql
query PastActivities($limit: Int, $offset: Int) {
  activities(limit: $limit, offset: $offset) {
    ...
```

A paginated list is one call. `usePagedQuery(key, { rows, rowsPerPage?,
variables? })` from `@/composables/queries` pages the query for you and provides
what `<Pagination>` needs, so the bar itself is empty in the template:

```ts
const { rows, loading, result } = usePagedQuery('videos', { rows: 20 })
const videos = computed(() => result.value?.videos?.results?.filter(Boolean) ?? [])
```

```vue
<TileCard v-for="_ in rows" loading />
<!-- skeleton count matches the page -->
<Pagination />
```

There is nothing to pass it: the page, the page size, the page sizes on offer,
the count, the loading flag and the move come from the enclosing `usePagedQuery`
(Vue `provide`/`inject`). Calling `<Pagination>` outside one throws with that
instruction. A list with its own page sizes says so once, next to its row count:
`usePagedQuery('upcomingActivities', { rows: 6, rowsPerPage: [6, 10] })`.

The count is the connection's `totalCount`, found by reading the query document
for the one field that selects it — not `results.length`, which is only the page.
Nothing has to be passed for it, and a query whose connection is unclear throws
at setup rather than counting the wrong list.

Where the list stands is in the **URL query**: `?page=3&rows=10`. That is what
makes the back button work: paginate to page 3, open an item, press back, and the
list is still on page 3 — the URL decides, before the query runs, so there is no
flash of page 1. Reload and a copied link work as well. `usePagination` writes
with `router.replace`, so turning pages does not pile up history entries; the
first page and the list's own page size are simply left out of the URL.

Two things in the app exist for that, and both break if you undo them:

1. `<RouterView>` is keyed on `viewKey` in `App.vue`, which is the location with
   the pagination params stripped. Keying on `fullPath` would remount the whole view
   on every page turn — dropping whatever the visitor set up in it (a filter, a
   search) and refetching from the first page.
2. `scrollBehavior` in `router/index.ts` returns `false` when the only change is
   the pagination params, otherwise a `replace` on a long list scrolls it back to
   the top.

Changing the page size keeps the record the visitor was on (same offset, counted
in the new page size), which is why the page number in the URL can jump: from
page 3 at 20 rows to `?page=5&rows=10`.

The list knows two moves, and a view only says what happened:

```ts
// a filter or a search changed what the list holds
watch(type, (value) => startOver({ type: value }))

// a table with its own pager (`PastActivities`)
const onPage = (event: DataTablePageEvent) => goTo(event.page + 1, event.rows)
```

`startOver(variables?)` goes back to the first page, keeps the page size the
visitor picked, and refetches with those variables merged into the query's own.
`goTo(page, rows)` is what `<Pagination>` calls; it handles the page-size case by
keeping the record, not the page number. Both only move the place — the query
follows the URL, so nothing has to call `refetch`.

The page in the URL is not trusted blindly: `?rows=500` becomes the largest size
the list offers, `?page=abc` becomes page 1, and a page past the end of the list
settles on the last page once `totalCount` is in. The address bar is rewritten to
match, so a copied link never names a place the list cannot be in.

Lists that page a PrimeVue `DataTable` by hand (`PastActivities`) skip
`<Pagination>` and use `goTo`/`:first="offset"`/`:rows="rows"` themselves.

One paginated list per route: the history entry holds a single place, and the
keys are not namespaced.

### Async Queries

`useQueryAsync` is useful when you want data **before** rendering the page
instead of showing a loading skeleton. It wraps Apollo in a `Promise` and
must be awaited:

```ts
import { useQueryAsync } from '@/composables/queries'

const query = await useQueryAsync('overviewNews', { limit: 25 })
const queryResults = query.result
```

Unlike the reactive `useQuery`, which returns `{ result, loading, refetch }`,
`queryAsync` resolves once the first network response arrives. Use it when the
component should not mount without data, or when you want to skip skeleton UI.
Wrap the whole `<script setup>` in a parent `<Suspense>` boundary when using
`await` at the top level.

## Apollo Client Architecture (`src/apollo.ts`)

Link chain (order matters):

```
loadingLink → authLink → errorLink → httpLink
```

- `loadingLink`: increments a counter in `loadingStore` for the global progress bar.
- `authLink`: injects `authorization: JWT <id_token>` from the OIDC store.
- `errorLink`: shows toast errors via `showError()` and decrements loading state.

**Warning**: `activeRequests` is a module-level variable, not a store ref. If a
request is dropped without reaching the `map()` callback, the loading counter
can drift. `router.afterEach()` has a 3-second safety reset.

## Component Conventions

- **Views** (`src/views/...`) are route-level pages. Some are lazy-loaded in
  `src/router/index.ts`.
- **Components** (`src/components/...`) are grouped by domain
  (`activities/`, `news/`, `ui/`, `placeholder/`).
- **UI primitives**: `Content.vue` (section wrapper), `SectionCard.vue` (the
  blue section bar: `name` prop is the title, `#info` slot takes a link or a
  filter, `#content` the body), `TileCard.vue` (**the** card — do not hand-build
  card markup), `EpaButton.vue` (legacy button — prefer the shadcn `Button` for
  new work). The generic primitives live in `src/components/ui/shadcn/`
  (button, card, input, select, table, skeleton, sheet, breadcrumb, pagination,
  dropdown menu, progress, carousel, sonner, spinner); add more with
  `npx shadcn-vue@latest add <name>`, and change one in place rather than
  wrapping it.
- **One card**: `TileCard` covers photo tiles, logo wells (`aspect="logo"`) and
  media-less text tiles, and renders its own skeletons (`loading`). It is the
  whole link, so a footer action is a `span`, never a nested button. Its layout
  follows the width it is given (container query at 320px): stacked photo on
  top in a five-across grid, compact row with the photo right in two- or
  three-across grids and on phones.
- **Loading states**: a skeleton must occupy the same box as the content it
  replaces. `TileCard` mirrors the loaded tile row for row, so pass loading
  tiles the same flags as real ones (`show-media`, `hide-action`,
  `skeleton-lines`, `skeleton-title-lines`). Bar heights are rendered line
  boxes, not font sizes — body text has an inherited 22.3px line height at the
  9.6px root, so a `2rem` bar is ~7px short per line. Reserve the aspect box on
  a wrapper and let the `Skeleton` fill it (`class="h-full"`). `Skeleton` is a
  shadcn primitive and takes only `class`; a `height="…"` prop is ignored and
  leaves a zero-height bar.
  `PlaceholderText` and `PastActivitiesPlaceholder` cover prose and the past
  activities table.
- **Images**: use `AppImage.vue` — it resolves `imageSrc()`, attaches
  `v-image-error`, lazy-loads below the fold and reserves the aspect box. Hero
  and slider images are the only ones that should be eager.

### Show Designs, Do Not Describe Them

For any design question, render it: a dev-only `/design` route or the real page
behind a temporary switch, with real content, screenshotted at a real viewport.
Offer 2–4 variants side by side and let the user pick from the picture. Never
answer a design question with prose or an ASCII sketch.

## Styling Rules

- **Tailwind CSS v4** is primary. Global utilities and custom variants are in
  `src/styles/style.css`.
- **shadcn/ui** primitives are vendored, plain Tailwind components in
  `src/components/ui/shadcn/`. `components.json` holds the registry config
  (`aliases.ui` → `@/components/ui/shadcn`). Customise a primitive in place;
  its defaults already use our type tokens (`text-body`, `text-meta`) because
  the registry's `text-sm` renders at 8.4px at the 60% root.
- There is no component CSS layer to defeat: a primitive and a call-site class
  are both Tailwind utilities, and `cn` from `@/lib/utils` makes the call site
  win — as long as the primitive's default is a **plain** utility. `dark:` and
  `data-[…]:` variants outrank a plain class (they add an attribute selector), so
  a `data-[size=default]:h-9` can never be overridden by `h-[3.5rem]`; primitives
  here use plain `h-9`/`h-8` for that reason. `class="…"` on `<Card>` or
  `<Button>` is otherwise enough — no `:pt`, no `!important`.
- `cn` is `tailwind-merge` **with our five semantic sizes registered as the
  `font-size` group**. Without that, every `text-*` counts as one group and only
  the last survives: `text-meta text-foreground` would drop one of them, which is
  what made the company page's navy button carry `text-foreground`. A component
  added by `npx shadcn-vue add` imports `cn` from the `cn` package — change it to
  `@/lib/utils`.
- Dark mode toggles the `.dark` class on `<html>`. Use `@custom-variant dark`
  in Tailwind.
- **Avoid** adding styles to `src/styles/style_old.scss` — it is legacy.

### Type Scale and Link Underlines

`html` is `60%`, so `1rem = 9.6px` and Tailwind's own `text-*` scale lands
below body copy (`text-2xl` is 14.4px). Size text with the tokens from the
`@theme` block in `src/styles/style.css`: `text-page-title` 25px,
`text-section` 21.6px, `text-card-title` 18.2px, `text-body` 15.4px,
`text-meta` 13.4px. `src/styles/fonts.css` maps `h1`–`h4` onto the same tokens
but is unlayered, so resizing a heading element with a utility needs the
important modifier (`text-card-title!`).

Every size in the app is one of those five tokens. The only things allowed off
the scale are glyph sizes on icon buttons. Card kickers, dates and type labels
are `text-meta` **in sentence case**: there is no `uppercase` or
`tracking-[…]` utility left in `src/`, because a second, smaller, all-caps step
below `meta` was the main source of the "fonts all over the place" complaint.

`src/styles/variables.css` only holds values something actually reads (content
width, radius, font family/base size, `--paragraph-spacing`). Colours come from
`src/styles/tokens.css`; a second palette or a second spacing scale in those
files is a bug, not a convenience.

### Colour and Spacing

Every colour is a semantic token from `src/styles/tokens.css`, mapped onto a
Tailwind colour by the `@theme inline` block in `style.css`: `bg-background` /
`text-foreground`, `bg-card`, `bg-popover`, `bg-muted` /
`text-muted-foreground`, `bg-accent`, `border-border`, `border-input`,
`bg-primary` / `text-primary-foreground`, and our own page layers
`bg-page-highlight` / `bg-page-tile` / `border-page-tile-border` /
`bg-page-logo-plate`, plus `bg-field` and `bg-skeleton`.
The loading bar is the clearest case of that escape hatch: `--skeleton` has
three steps (`--skeleton` on the page/card, `--skeleton-tile` on a navy tile,
`--skeleton-primary` on the navy section bar) and the host redefines the token
(`class="[--skeleton:var(--skeleton-tile)]"`), so every `Skeleton` inside it —
siblings, slots, nested placeholders — follows the surface it was dropped on
without being told.
No surface, border or muted-text colour in `src/` carries a `dark:` variant any
more: if a spot needs a different colour at night, the token flips. Two
exceptions survive, both for legibility: the brand accent
(`text-primary` + `dark:text-primary-300`, since the navy is unreadable at
night) and `TileCard`'s redefinition of `--muted-foreground` for its own darker
tile. That redefinition is the allowed escape hatch — a component may re-point a
token for its subtree, never a literal `text-slate-500`. No fallback hexes in
`var()`: the token always exists.

Tailwind `slate`/`white`/`black` are reserved for text and scrims _over
photographs_: hero scrim, mobile-menu caption, video letterbox.

Spacing is the `0.25rem` scale (`1rem = 9.6px`). Page gutter `px-6 md:px-10`,
card padding `1rem`, grid gaps `gap-3`/`gap-4`. Box rhythm takes a scale step
rather than an arbitrary `p-[1.2rem]`; a measured one-off keeps its value and
says why in a comment (`PlaceholderText`'s line-box gap is the example).
(`--paragraph-spacing: 1.1rem` is the rich-text rhythm, not a box padding.)

Rounding is one value, `4px` (`--border-radius`). The whole Tailwind
`rounded-*` scale is pinned to it, so a call site writes `rounded` and nothing
else. Square edges are for surfaces glued to a
parent (header dropdown, table under a section bar, media flush to a compact
tile); `rounded-full` is only for real circles and pills, never for a square
icon button. Media inside a 1px border uses
`rounded-t-[calc(var(--border-radius)-1px)]` so it follows the inner curve.
If a `rounded-[…]` arbitrary value appears in a diff, the token is missing.

The underline exists once: `.link` in `src/styles/main.css` slides an `::after`
bar in with `scaleX(0) → scaleX(1)`. Markdown links use `.text a` in
`fonts.css` (a `background-size` gradient, because inline links must wrap).
Never redeclare `background`, `background-size` or `text-decoration` for
either inside a `<style scoped>` block: scoped selectors outrank the global
class and silently kill the animation.

`yarn type-check` cannot see CSS, so a style change is only checked once you
have hovered it in a browser (`yarn dev`, then one element of each distinct
kind of `class="link"` caller).

## Routing

- History mode router (`createWebHistory`).
- Dynamic routes use `props: true` to pass URL params as component props.
- Auth routes (`/auth/callback`, `/auth/state`) are special — do not add guards
  or loading logic to `/auth/callback` or OIDC state will break.
- Optional environment variable `VITE_REDIRECT_LOGGEDIN` causes authenticated
  users to be redirected to the legacy frontend.

## Auth (OIDC)

- Store: `src/stores/oidcStore.ts` using `oidc-client-ts` with PKCE.
- The app waits for `oidcStore.initializeAuth()` before mounting (`main.ts`).
- `UserManager` events (`userLoaded`, `userUnloaded`, `accessTokenExpired`)
  keep the reactive `user` ref in sync.
- Log in/out: `oidcStore.login()` / `oidcStore.logout()`.

## i18n (Translations)

- Keys are **English source strings**, not IDs:
  ```vue
  <script setup lang="ts">
  import { useGettext } from 'vue3-gettext'
  const { $gettext } = useGettext()
  </script>
  <template>
    <h2>{{ $gettext('Past activities') }}</h2>
  </template>
  ```
- The language switcher (`src/components/ui/LanguageSwitcher.vue`) calls a
  GraphQL mutation (`setLanguage`) and then refetches all active Apollo queries.
- Available languages: `en`, `nl`.
- Translation pipeline: `.vue`/`.ts` → `yarn gettext:extract` → `.po` files
  (translated by humans) → `yarn gettext:compile` → `src/language/translations.json`.

## Environment Variables

All runtime env vars **must** be prefixed with `VITE_` to be visible in the
browser. The build uses `vite-plugin-env-runtime` to emit `config.js` for
runtime access without rebuild.

Key variables:

- `VITE_AMELIE_GRAPHQL_API` — GraphQL endpoint
- `VITE_AMELIE_MEDIA_URL` — CDN/media prefix for images
- `VITE_OIDC_CLIENT`, `VITE_OIDC_URL`, `VITE_OIDC_SCOPE` — OIDC config
- `VITE_OLD_FRONTEND_URL` — Link to legacy site
- `VITE_REDIRECT_LOGGEDIN` — Optional: redirect authed users to legacy site
- `VITE_DEFAULT_LANGUAGE` — Default i18n locale
- `VITE_SENTRY_DSN` / `VITE_SENTRY_ENVIRONMENT` — Error monitoring

## Branches & CI

- **Default branch**: `main` (development).
- **Production branch**: `production` — **protected**. Do not push directly to
  it. The Docker image is built on every push and PR. The build argument
  `BUILD_OBFUSCATE=true` is set **only** when `github.ref_name == 'production'`.
- **Container registry**: `ghcr.io/inter-actief/amelink`.
- The `build-docker.yml` workflow also runs `yarn` build steps inside the
  Dockerfile, so a failing build on PR will block merge.

## Common Gotchas

1. **GraphQL types and codegen**: `src/gql/` is fully generated. Never hand-edit
   files in that directory.
2. **Date formatting**: Use `formattedData()` or `formattedTime()` from
   `src/functions/functions.ts`. `formattedData` takes weekday/month names from
   `Intl.DateTimeFormat` and the order of the parts from a gettext msgid, so a
   new language needs no name tables, just a translation.
3. **Markdown rendering**: Rich text fields from the API are Markdown. Use
   `markedText()` from `src/functions/functions.ts`; it runs `marked()` +
   `sanitize-html`. It is **async** because `marked` v15 returns a Promise.
4. **Sentry release**: Hardcoded to `'0.0.1'` in `src/main.ts`. Update if you
   change versioning.
5. **No unit tests exist yet** (`find src -name "*.spec.ts"` returns nothing).
   The test runner is Vitest + jsdom.
6. **Build splits**: `vite.config.ts` has extensive `manualChunks` config. If
   you add a large new dependency, consider adding it to the chunking strategy.
7. **CKEditor**: Bundled as a single chunk (`ckeditor`). If you touch editor
   config, verify the build chunk does not bloat.
8. **There is no component auto-import.** Every component used in a template must
   be imported in that file's `<script setup>`. A missing import does not fail
   the build or `vue-tsc`: Vue renders the tag as a plain HTML element, so
   `<Button>` silently becomes an unstyled native `<button>` (the company page's
   “Website” link did nothing) and `<Content>` loses the page gutter. After any
   component work run:

   ```bash
   yarn check:template-imports
   ```

   `scripts/check-template-imports.mjs` reads only the `<script>` blocks — a
   naive “does the name appear after `<script`” test includes the template in
   script-first files and silently passes.

## File Map for Quick Reference

```
src/
├── apollo.ts              # Apollo client, links, auth
├── main.ts                # App bootstrap, Sentry, error handler
├── App.vue                # Root layout, progress bar, Suspense
├── router/index.ts        # All routes
├── composables/
│   ├── queries.ts         # Typed query/mutation registry (USE THIS)
│   └── util.ts            # imageSrc(), etc.
├── stores/
│   ├── oidcStore.ts       # OIDC auth
│   ├── languageStore.ts   # i18n + GraphQL language mutation
│   ├── themeStore.ts      # light/dark/system toggle
│   └── loadingStore.ts    # Global loading counter
├── functions/functions.ts # Date format, markdown render, helpers
├── constants/
│   └── pageCategories.ts  # mainMenu (Header + breadcrumb logic)
├── components/ui/         # Reusable primitives (Content, SectionCard, ...)
├── components/placeholder/# Skeleton loaders
├── views/                 # Route pages
└── queries/queries.gql    # Source GraphQL operations
```

---

## Code Style

The repo uses **Prettier** + **ESLint** with the following conventions:

| Tool     | Config             | Notes                                                          |
| -------- | ------------------ | -------------------------------------------------------------- |
| Prettier | `.prettierrc.json` | `semi: false`, `singleQuote: true`, `printWidth: 100`          |
| ESLint   | `eslint.config.ts` | Vue flat/essential, vue-ts recommended, vitest for `__tests__` |

Run before committing:

```bash
yarn format
# yarn lint is currently broken, see below
```

> **`yarn lint` currently crashes on config load**: the stale
> `eslint.config.js` shadows `eslint.config.ts`. It runs with `--fix`, so it
> can rewrite files before failing. `yarn type-check` is the working gate.

ESLint intentionally disables these rules:

- `no-unused-vars` / `@typescript-eslint/no-unused-vars` — off
- `@typescript-eslint/no-explicit-any` — off

## Filing Pull Requests

The repository has a **PR template** at `.github/PULL_REQUEST_TEMPLATE.md`.
Every PR description must answer the following checklist:

- **What the PR fixes** — short description of the bug or feature.
- **Issue references** — `Fixes/References Inter-Actief/amelink#<id>`.
- **Privacy / data exports impact** — yes/no.
- **Package updates** — yes/no.
- **Translation support** — "yes, I wrapped new strings in `$gettext`" / no.
- **Routing changes** — yes/no.
- **Environment variable changes** — yes/no (and update `.env.d.ts` types if yes).
- **Testing** — yes/no.

### PR Titles

Titles become commit messages. The repo does **not** use strict conventional
commits. Prefer descriptive sentence-case titles that state what changed:

- **Bad**: `fix: adjust padding in Header.vue`
- **Good**: `Fix mobile header padding and route guards`

### Descriptions

Open with the **problem**, not an implementation inventory. End the
description with attribution, for example `Created with <model> in pi.`
Include subagent models if they wrote part of the change.

### Opening the PR

Create a branch, push it, and open a pull request against `main`:

```bash
git checkout -b <topic-branch>
git add ...
git commit

git push -u origin <topic-branch>
```

Before submission:

- Check the title and description against the checklist above.
- Inspect the diff for secrets, `.env.local` files, or private details.
- Verify `yarn type-check` and `yarn lint` pass.
- Rebase onto latest `main` if the branch is stale.

### Attribution

If you leave comments on PRs on behalf of the user, prefix them with:

```md
> [!NOTE]
> 🤖 **<model> responding on behalf of <user>**

Actual comment starts here.
```

Use the verified public model name and the user's name or GitHub login. Do
not add horizontal rules, Setext underlines, headings, or signatures. Lead
with the conclusion, cite relevant code or checks, and keep it concise.

---

## Updating Stale Branches

When asked to rebase or update an old branch, do not rebase blindly. Decide
whether the PR still belongs in the product.

### Disposition

| Verdict       | When to use                                                                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MODERNIZE** | The goal is still useful and the implementation shape is still right. Rebase, resolve conflicts, test, update.                                                                               |
| **REWORK**    | The goal is still useful, but a mechanical rebase would preserve the wrong implementation. Explain the smallest credible rewrite. Stop before pushing unless the user also asked for rework. |
| **CLOSE**     | The PR is superseded, obsolete, directionally wrong, or no longer worth its cost. Cite concrete evidence. Do not rebase an obsolete branch.                                                  |

### Steps for MODERNIZE

1. `git fetch origin` (base branch and PR branch).
2. Record the PR head SHA.
3. Rebase the PR's commits onto the freshly fetched base branch.
4. Resolve each conflict according to the PR's **current intent** and the base
   branch's newer invariants. If a conflict reveals an architecture
   disagreement, stop and reconsider the disposition.
5. Compare pre/post rebase with `git range-diff` and inspect the final diff.
   Confirm no intentional behavior disappeared and no already-landed behavior
   was reintroduced.
6. Run focused checks for the touched area (`yarn type-check`, build, etc.).
7. Push with `--force-with-lease` tied to the previously observed remote head.
   If the lease fails, fetch and reassess rather than overwriting new work.

### What changed around it?

Before deciding, inspect commits added to the base branch since the PR
diverged. Ask:

- Has the same problem already been solved?
- Did APIs, types, schemas, or architectural boundaries change?
- Would landing this restore old behavior or create two ways to do the same thing?
- Is the original benefit still large enough to justify the maintenance cost?

Age alone is not a reason to keep a PR alive. Sunk effort is not a reason to
keep a PR alive.
