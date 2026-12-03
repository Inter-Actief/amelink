# Amelink — Agent Context

## What is this?

Amelink is the modern Vue 3 frontend for **Inter-Actief**, a study association at the University of Twente. It is a single-page application that consumes a GraphQL backend called **Amelie** to display activities, news, committees, company partnerships, publications, education pages, videos, and user authentication.

## Tech Stack

- **Vue 3** with Composition API and `<script setup>`
- **TypeScript 5.7** — strict, uses `vue-tsc` for type-checking
- **Vite 6** for building and dev server
- **Tailwind CSS v4** + **shadcn/ui** (shadcn-vue on reka-ui), styled from our own tokens
- **Apollo Client 3** for GraphQL, fully typed via GraphQL Codegen
- **Pinia** for state management
- **oidc-client-ts** for OpenID Connect (PKCE) authentication
- **vue3-gettext** for internationalization (English + Dutch)
- **Sentry** for error monitoring
- **Vitest + jsdom** for unit tests (currently no tests written)

## Key Architectural Decisions

### GraphQL is typed end-to-end

All GraphQL operations live in `src/queries/queries.gql`. Running `yarn codegen` generates `TypedDocumentNode`s into `src/gql/`. The composable `src/composables/queries.ts` maps string names to these documents.

A list that pages uses `usePagedQuery(key, { rows })` from that module instead of
`useQuery`: it pages the query, counts the connection in the result, and renders
as a bare `<Pagination />`. Where the list
stands lives in the URL (`?page=3&rows=10`), which is why `<RouterView>` in
`App.vue` is keyed on a pagination-stripped location — see the Pagination section
of the amelink skill before touching either.

**Always use the registry composable** — do not import `useQuery` directly from `@vue/apollo-composable`:

```ts
// Correct
import { useQuery } from '@/composables/queries'
const { result, loading, refetch } = useQuery('latestNews', { limit: 3 })
```

### Apollo Link Chain

`src/apollo.ts` configures the client with a chain of links:

```
loadingLink → authLink → errorLink → httpLink
```

- `loadingLink` drives a global progress bar via `loadingStore`.
- `authLink` injects the user's OIDC `id_token` as `authorization: JWT <token>`.
- `errorLink` shows toast messages and guards against loading-state leaks.

### App Mounting is Gated on Auth

In `src/main.ts`, the app **does not mount** until `oidcStore.initializeAuth()` resolves. This ensures the router and Apollo auth link have a valid (or null) user before any UI renders.

### Markdown from the API is Sanitized

Rich text fields returned by the API are Markdown. The helper `markedText()` in `src/functions/functions.ts` runs them through `marked` (v15, async) and `sanitize-html`. Processed HTML is typically bound with `v-html`.

### UI primitives are shadcn/ui

Every generic primitive — button, card, input, select, table, skeleton, sheet,
breadcrumb, pagination, dropdown menu, progress, carousel, sonner, spinner — is
a shadcn-vue component in `src/components/ui/shadcn/`. They are plain Tailwind
components we own: read one before using it, and change it here rather than
wrapping it. `components.json` at the repo root is the registry config
(`aliases.ui` → `@/components/ui/shadcn`), so more arrive with:

```bash
npx shadcn-vue@latest add <name>
```

Customise a primitive in place, with our token names — never with a new hex or
an arbitrary value that could have been a token. The three changes already made
are the pattern to follow:

- `text-sm` → the semantic size from `@theme` (`text-body`, `text-meta`), because
  the root is at 60% and Tailwind's own scale inverts the hierarchy;
- `Skeleton` is `bg-skeleton`, the step Lara's skeleton used, instead of
  `bg-primary/10`, which is invisible on a navy tile. The bar has three steps
  (`--skeleton`, `--skeleton-tile`, `--skeleton-primary`) and the _container_
  picks one by redefining `--skeleton`: `TileCard` sets
  `[--skeleton:var(--skeleton-tile)]` and the navy section bar
  `[--skeleton:var(--skeleton-primary)]`, so a nested `Skeleton` — including
  one passed in a slot — follows its surface without a prop;
- `Spinner` takes a `label` so the loading text can be translated.

A new component from the CLI imports `cn` from the `cn` package it expects.
That package is gone: change the import to `@/lib/utils` (the same function, with
our type scale registered) or the build fails.

`cn` in `src/lib/utils.ts` is `tailwind-merge` with one extension: the five
semantic sizes are declared as the `font-size` group. Without that, tailwind-merge
puts every `text-*` in one group and keeps only the last one, so
`class="text-meta text-foreground"` would silently lose either the size or the
colour — which is how the company page's “Website” button ended up dark-on-navy
in light mode. With it, a size and a colour coexist and the call site still wins
over the primitive's default. Tailwind beats a primitive because both are
utilities in the same layer — there is no component layer to defeat — so a
`class="…"` on `<Card>` or `<Button>` is enough, _except_ against a `dark:` or
`data-[…]:` default, which carries an attribute selector (see the gotchas).

Our own composites stay in `src/components/ui/` next to the shadcn folder:
`SectionCard` (a card with the navy section bar), `TileCard` (the card),
`Pagination` (server-driven pages on top of the shadcn pagination), `AppImage`,
`Content`, `PinnedBadge`, the language/theme switchers and `Logo`.

### Shared Style Primitives Have One Implementation

The animated link underline exists once, as `.link` in `src/styles/main.css`
(an `::after` bar sliding in from the left); Markdown links use `.text a` in
`fonts.css`. Never redeclare `background`, `background-size` or
`text-decoration` for either in a `<style scoped>` block — scoped selectors
outrank the global class and silently reset the effect.

Text sizes come from the semantic tokens in the `@theme` block of
`src/styles/style.css` (`text-page-title` 25px, `text-section` 21.6px,
`text-card-title` 18.2px, `text-body` 15.4px, `text-meta` 13.4px). `html` is at
`60%`, so Tailwind's own `text-*` scale lands below the body size and inverts
the hierarchy. Nothing else is allowed: card kickers, dates and type labels are
`text-meta` in sentence case, and no `uppercase`/`tracking-[…]` utility exists
in `src/` any more. `src/styles/variables.css` keeps only values something
reads (width, radius, fonts, the body size); every colour comes from
`src/styles/tokens.css`.

Rounding is `4px` (`--border-radius`) on every boxed surface, and the whole
Tailwind `rounded-*` scale points at it, so `rounded` is the only thing a call
site needs to say. Square corners exist only where a surface is glued to its
parent (the header dropdown, a table under a section bar); `rounded-full` only
for real circles and pills. See the comment above `@theme inline` in
`src/styles/style.css`.

### Colour comes from the theme, never from Tailwind's palette

`src/styles/tokens.css` is the only place a colour value is written. It has two
layers: a neutral ramp (`--surface-*`, slate on light, zinc on dark) plus the
brand navy (`--brand-*`), and above them the semantic names the components
read. Those are shadcn/ui's token set — `--background`, `--foreground`,
`--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`,
`--destructive`, `--border`, `--input`, `--ring` — plus four groups of ours:
`--field` / `--field-focus` for form surfaces, `--skeleton`, and the page
layers `--page-highlight` / `--page-tile` / `--page-tile-border` /
`--page-logo-plate`.

The `@theme inline` block in `src/styles/style.css` maps each one onto a
Tailwind colour, so a call site says the utility and never the variable:
`bg-page-tile`, `border-page-tile-border`, `text-muted-foreground`,
`bg-card`, `text-primary`, `dark:text-primary-300` (the brand ramp is
`--color-primary-50…950`).

There are three consequences, all of them rules:

1. **No `dark:` surface or text variants.** A token already flips. Cards,
   bands, borders and muted text used to carry five `dark:` overrides across
   `TileCard`, `RecentThings` and `PinnedBadge`; they now read the token. What
   survives is only the brand-accent step (`text-primary` →
   `dark:text-primary-300`, because the navy is unreadable on a night surface)
   and `TileCard`'s one local muted-text redefinition.
2. **No fallback hexes.** `var(--foreground, #1e1e1e)` means someone doubted the
   token exists; it always does. Plain `var(--foreground)`.
3. **A component may redefine a token for its own subtree.** `TileCard` sets
   `--muted-foreground: var(--surface-200)` on dark, because its tile is a
   darker surface and the theme's muted grey is too dim there. That is the
   escape hatch — not a local `text-slate-500`.

Tailwind's `slate`/`white`/`black` are allowed only _over media_: the hero
scrim, the mobile-menu caption, the video letterbox, where a theme token would
be wrong because the thing underneath is a photograph.

Spacing follows the `0.25rem` scale (`1rem = 9.6px` at the 60% root). The page
gutter is `px-6 md:px-10`, card padding `1rem` (`py-4`), and box rhythm takes a
scale step rather than an arbitrary `p-[1.2rem]`. A measured one-off keeps its
value and says why in a comment.

## Design Work: Show the Thing

Whenever UI or design is being discussed — layout, cards, navigation, colours,
spacing — do not describe it in prose and do not answer with an ASCII sketch.
Build it and put it in front of the user:

1. Make the real thing render (a dev-only route such as `/design`, or the actual
   page behind a temporary switch), with realistic content, not lorem ipsum.
2. Screenshot it at a real viewport and show the image.
3. Offer 2–4 concrete variants side by side, so the choice is visual.
4. Only then ask which one to keep, and give the user the option to reply.

Text descriptions of a design are treated as no answer at all.

## Verifying UI Changes

`yarn type-check` cannot see CSS or the rendered result, so it is not evidence
that a UI change works. Reproduce on the reported revision, check one element
of every distinct call site of a shared class, assert the property you care
about (e.g. `::after` transform reaching `scaleX(1)`, not "something changed"),
and say what you covered. Probe recipes are in the amelink skill.

## Directory Guide

| Path                              | Purpose                                                                                                                                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/apollo.ts`                   | Apollo client configuration, link chain                                                                                                                                                   |
| `src/main.ts`                     | App creation, plugins, Sentry, global error handler                                                                                                                                       |
| `src/App.vue`                     | Root layout: progress bar, `<Suspense>`, `<Header>`, `<Footer>`                                                                                                                           |
| `src/router/index.ts`             | All routes; lazy-loaded where appropriate                                                                                                                                                 |
| `src/composables/queries.ts`      | **The only entrypoint** for GraphQL queries/mutations (`useQuery`, `usePagedQuery`)                                                                                                                                     |
| `src/composables/util.ts`         | `imageSrc()` helper for media URLs                                                                                                                                                        |
| `src/stores/oidcStore.ts`         | OIDC auth with `oidc-client-ts`                                                                                                                                                           |
| `src/stores/languageStore.ts`     | Language switching + GraphQL `setLanguage` mutation                                                                                                                                       |
| `src/stores/themeStore.ts`        | `light`/`dark`/`system` theme toggle                                                                                                                                                      |
| `src/stores/loadingStore.ts`      | Global request-loading counter                                                                                                                                                            |
| `src/functions/functions.ts`      | Date formatting, Markdown rendering, device detection                                                                                                                                     |
| `src/constants/pageCategories.ts` | `mainMenu` array — drives the header nav and breadcrumbs                                                                                                                                  |
| `src/components/ui/`              | Our composites: `Content`, `SectionCard` (page/section bar), `TileCard` (**the** card), `AppImage`, `Pagination`, `PinnedBadge`, `Logo`, `ImageFade`, `LanguageSwitcher`, `ThemeSwitcher` |
| `src/components/ui/shadcn/`       | Vendored shadcn/ui primitives (button, card, table, select, sheet, …) — see “UI primitives are shadcn/ui”                                                                                 |
| `src/components/placeholder/`     | Skeletons that mirror real layouts: `PlaceholderText`, `PastActivitiesPlaceholder` (cards load through `TileCard`'s own `loading` state)                                                  |
| `src/views/`                      | Route-level pages                                                                                                                                                                         |
| `src/queries/queries.gql`         | Source GraphQL operations                                                                                                                                                                 |
| `src/gql/`                        | **Generated** types and TypedDocumentNodes — do not edit                                                                                                                                  |
| `src/styles/tokens.css`           | **The only place a colour is written**: the neutral ramp, the brand navy and the semantic tokens                                                                                          |
| `src/styles/style.css`            | Tailwind v4 imports, the `@theme` token map, custom utilities                                                                                                                             |
| `components.json`                 | shadcn-vue registry config (aliases, style, where the CSS lives)                                                                                                                          |

## i18n Conventions

- Translation keys are **English sentences**, not identifiers:
  ```vue
  {{ $gettext('View all activities') }}
  ```
- Available: `en`, `nl`.
- Pipeline: `yarn gettext:extract` → edit `.po` files → `yarn gettext:compile` → `src/language/translations.json`.
- Switching language calls a GraphQL mutation, then refetches all active queries.

## Environment Variables

All public env vars must be prefixed with `VITE_`.

| Variable                                                 | Purpose                                         |
| -------------------------------------------------------- | ----------------------------------------------- |
| `VITE_AMELIE_GRAPHQL_API`                                | GraphQL endpoint URL                            |
| `VITE_AMELIE_MEDIA_URL`                                  | Media/image CDN prefix                          |
| `VITE_BASE_URL`                                          | Application base URL (no trailing slash)        |
| `VITE_OIDC_CLIENT` / `VITE_OIDC_URL` / `VITE_OIDC_SCOPE` | OIDC configuration                              |
| `VITE_OLD_FRONTEND_URL`                                  | Legacy frontend URL (linked as "Old website")   |
| `VITE_REDIRECT_LOGGEDIN`                                 | If set, authenticated users are redirected here |
| `VITE_DEFAULT_LANGUAGE`                                  | Default locale (`en` or `nl`)                   |
| `VITE_SENTRY_DSN` / `VITE_SENTRY_ENVIRONMENT`            | Error monitoring                                |

## Build & Deploy

- Docker multi-stage build: Node Alpine → Nginx unprivileged.
- Build-time: `yarn codegen` → `yarn gettext:compile` → `yarn build`.
- CI publishes to GitHub Container Registry (`ghcr.io/inter-actief/amelink`).
- `BUILD_OBFUSCATE` controls minification on the `production` branch.

## Gotchas for Agents

1. **Never edit `src/gql/` by hand.** Always modify `src/queries/queries.gql` and run `yarn codegen`.
2. **`markedText()` is async.** In components, you usually need `watch(..., async ...) + ref()` to bind the result.
3. **No existing test files.** If asked to write tests, scaffold them in `src/__tests__/` or alongside components.
4. **The `activeRequests` counter in `apollo.ts` is module-level state.** It can drift if requests are cancelled. There is a `router.afterEach` safety reset after 3 seconds.
5. **Sentry release is hardcoded** to `'0.0.1'` in `main.ts`. Update it if you introduce versioning.
6. **Image paths** should always go through `imageSrc()` to get the CDN prefix and fallback placeholder.
7. **Use `v-image-error`** directive on `<img>` tags for automatic placeholder fallback on broken images.
8. **The legacy SCSS file** `src/styles/style_old.scss` exists but is not actively used for new work.
9. **If adding a large npm dependency**, check `vite.config.ts` manual chunks. Adding it to an existing chunk (or creating a new one) keeps the bundle strategy healthy.
10. **Auth callback route (`/auth/callback`) must stay lightweight.** Do not add route guards or loading states that could interfere with OIDC state parsing.
11. **`yarn lint` is currently broken.** A stale `eslint.config.js` shadows `eslint.config.ts` and crashes on load (`Named export 'rules' not found` from the CJS `eslint-plugin-vue`). Deleting the `.js` lets ESLint load the TS config but surfaces ~108 pre-existing errors. Also note it runs with `--fix`: it rewrites files _before_ failing.
12. **Heading sizes are set by unlayered `fonts.css`.** Its `h1`–`h4` rules beat any Tailwind utility, so overriding a heading's size with a token utility needs the important modifier (`text-card-title!`).
13. **A skeleton must occupy the same box as the content it stands in for.** `TileCard`'s `loading` state mirrors the loaded tile row for row, so a loading tile needs the same shape flags as the real one (`show-media`, `hide-action`, `skeleton-lines`, `skeleton-title-lines`). Skeleton bar heights are _rendered line boxes_, not font sizes: body text has an inherited 22.3px line height at the 9.6px root, so a "2rem" bar is 7px short per line. Reserve the aspect box on a wrapper and let the `Skeleton` fill it (`class="h-full"`). `Skeleton` is a shadcn primitive and takes **only** `class`: `height="2.3rem"` is silently rendered as an HTML attribute and leaves a zero-height bar.
14. **A new shadcn primitive may bring Tailwind's own type scale with it.** The registry ships `text-sm`/`text-base`, which at the 60% root render at 8–10px. Set the primitive's default size to a `@theme` token (`text-body` in a button, `text-meta` in a menu label) rather than patching every call site. Note that a variant default (`dark:bg-input/30`, `data-[size=default]:h-9`) has a **higher specificity** than the plain utility a call site passes, so it cannot be overridden from the call site at all: either repeat the variant there, or turn it into a plain class in the primitive (that is why `SelectTrigger` sizes with `h-9`/`h-8` instead of a `data-[size=…]:` variant).
15. **`components.d.ts` and `unplugin-vue-components` are gone.** Every component is imported explicitly; there is no auto-import to fall back on. A missing import is silent — `<Button>` renders as an unstyled native `<button>` and `<Content>` loses the page gutter, with a green type-check either way — so `yarn check:template-imports` (which parses the `<script>` blocks only, not “everything after `<script`”) is part of finishing any component work.
