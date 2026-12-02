# Amelink — Agent Context

## What is this?

Amelink is the modern Vue 3 frontend for **Inter-Actief**, a study association at the University of Twente. It is a single-page application that consumes a GraphQL backend called **Amelie** to display activities, news, committees, company partnerships, publications, education pages, videos, and user authentication.

## Tech Stack

- **Vue 3** with Composition API and `<script setup>`
- **TypeScript 5.7** — strict, uses `vue-tsc` for type-checking
- **Vite 6** for building and dev server
- **Tailwind CSS v4** + **PrimeVue 4** with a custom Lara-based preset (`iaPreset`)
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

### CSS Layers

PrimeVue is loaded in its own CSS layer (`primevue`) with this order:

```
theme, base, primevue, components, utilities
```

This allows Tailwind utilities to override PrimeVue component styles cleanly.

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
reads (width, radius, fonts, the two brand colours); all other colours come
from the PrimeVue preset.

Rounding is `4px` (`--border-radius`) on every boxed surface, and the whole
Tailwind `rounded-*` scale plus PrimeVue's `border.radius.*` point at it, so
`rounded` is the only thing a call site needs to say. Square corners exist only
where a surface is glued to its parent (the header dropdown, a table under a
section bar); `rounded-full` only for real circles and pills. See the comment
above `@theme inline` in `src/styles/style.css`.

### Colour comes from the theme, never from Tailwind's palette

Every background, border and text colour in a component is a `--p-*` semantic
token: `--p-page-background` / `--p-page-highlight` / `--p-page-tile` /
`--p-page-tile-border` / `--p-page-logo-plate` for surfaces, `--p-content-background` /
`--p-content-border-color` / `--p-content-hover-background` for content,
`--p-text-color` / `--p-text-muted-color` for text, and `--p-primary-color`
(or the `primary` Tailwind alias) for brand.

There are three consequences, all of them rules:

1. **No `dark:` surface or text variants.** A token already flips. Cards,
   bands, borders and muted text used to carry five `dark:` overrides across
   `TileCard`, `RecentThings` and `PinnedBadge`; they now read the token. What
   survives is only the brand-accent step (`text-primary` →
   `dark:text-[var(--p-primary-300)]`, because the navy is unreadable on a
   night surface) and `TileCard`'s one local muted-text redefinition.
2. **No fallback hexes.** `var(--p-text-color, #1e1e1e)` means someone doubted
   the token exists; it always does. Plain `var(--p-text-color)`.
3. **A component may redefine a token for its own subtree.** `TileCard` sets
   `--p-text-muted-color: var(--p-surface-200)` on dark, because its tile is a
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

| Path                              | Purpose                                                                                                                                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/apollo.ts`                   | Apollo client configuration, link chain                                                                                                                                                      |
| `src/main.ts`                     | App creation, plugins, Sentry, global error handler                                                                                                                                          |
| `src/App.vue`                     | Root layout: progress bar, `<Suspense>`, `<Header>`, `<Footer>`                                                                                                                              |
| `src/router/index.ts`             | All routes; lazy-loaded where appropriate                                                                                                                                                    |
| `src/composables/queries.ts`      | **The only entrypoint** for GraphQL queries/mutations (`useQuery`, `usePagedQuery`)                                                                                                          |
| `src/composables/util.ts`         | `imageSrc()` helper for media URLs                                                                                                                                                           |
| `src/stores/oidcStore.ts`         | OIDC auth with `oidc-client-ts`                                                                                                                                                              |
| `src/stores/languageStore.ts`     | Language switching + GraphQL `setLanguage` mutation                                                                                                                                          |
| `src/stores/themeStore.ts`        | `light`/`dark`/`system` theme toggle                                                                                                                                                         |
| `src/stores/loadingStore.ts`      | Global request-loading counter                                                                                                                                                               |
| `src/functions/functions.ts`      | Date formatting, Markdown rendering, device detection                                                                                                                                        |
| `src/constants/pageCategories.ts` | `mainMenu` array — drives the header nav and breadcrumbs                                                                                                                                     |
| `src/components/ui/`              | Reusable primitives: `Content`, `SectionCard` (page/section bar), `TileCard` (**the** card), `AppImage`, `Pagination`, `EpaButton`, `Logo`, `ImageFade`, `LanguageSwitcher`, `ThemeSwitcher` |
| `src/components/placeholder/`     | Skeletons that mirror real layouts: `PlaceholderText`, `PastActivitiesPlaceholder` (cards load through `TileCard`'s own `loading` state)                                                     |
| `src/views/`                      | Route-level pages                                                                                                                                                                            |
| `src/queries/queries.gql`         | Source GraphQL operations                                                                                                                                                                    |
| `src/gql/`                        | **Generated** types and TypedDocumentNodes — do not edit                                                                                                                                     |
| `src/styles/themePreset.ts`       | Custom PrimeVue preset (`iaPreset`)                                                                                                                                                          |
| `src/styles/style.css`            | Tailwind v4 imports, custom utilities, layers                                                                                                                                                |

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
13. **A skeleton must occupy the same box as the content it stands in for.** `TileCard`'s `loading` state mirrors the loaded tile row for row, so a loading tile needs the same shape flags as the real one (`show-media`, `hide-action`, `skeleton-lines`, `skeleton-title-lines`). Skeleton bar heights are _rendered line boxes_, not font sizes: body text has an inherited 22.3px line height at the 9.6px root, so a "2rem" bar is 7px short per line. Reserve the aspect box on a wrapper and let the `Skeleton` fill it (`height="100%"`); a `Skeleton` given an aspect class renders at PrimeVue's inline `height: 1rem`.
