import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import graphqlLoader from 'vite-plugin-graphql-loader'
import tailwindcss from '@tailwindcss/vite'
import EnvRuntime from 'vite-plugin-env-runtime'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vite.dev/config/
/** @type {import('vite').UserConfig} */
export default defineConfig({
    plugins: [
        EnvRuntime({
            filename: 'config.js',
            include: 'VITE_*',
            name: 'AMELINK',
        }),
        vue(),
        vueDevTools(),
        graphqlLoader(),
        tailwindcss(),
        //visualizer(), // Uncomment to view information about build bundle
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    css: {},
    build: {
        // Target should be es2020 or above (if want to use import.meta)
        // https://esbuild.github.io/content-types/#javascript
        target: 'esnext', // Newest JS
        minify: process.env.BUILD_OBFUSCATE?.toLocaleLowerCase() != 'false',
        sourcemap: process.env.BUILD_OBFUSCATE?.toLocaleLowerCase() == 'false',
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (!id.includes('node_modules')) return

                    // ── CKEditor ────────────────────────────────────────────
                    // 30+ packages; isolate completely so the rest of the app
                    // is not penalised by its size on first load.
                    if (id.includes('@ckeditor') || id.includes('/ckeditor5/')) return 'ckeditor'

                    // ── Sentry error monitoring ─────────────────────────────
                    // @sentry/vue, @sentry/browser, @sentry/core,
                    // @sentry-internal/replay, feedback, browser-utils, …
                    if (id.includes('@sentry') || id.includes('sentry-internal')) return 'sentry'

                    // ── shadcn/ui primitives (reka-ui + the hooks they use) ──
                    // One chunk: every primitive shares reka-ui, so splitting it
                    // further only adds requests. tailwind-merge rides along: it
                    // is only reachable through a primitive's `cn`.
                    if (
                        id.includes('reka-ui') ||
                        id.includes('@vueuse/') ||
                        id.includes('tailwind-merge')
                    )
                        return 'shadcn'

                    // Icons (lucide) — every primitive's chevrons and checks.
                    if (id.includes('@lucide/')) return 'icons'

                    // Toast + carousel runtimes.
                    if (id.includes('vue-sonner') || id.includes('embla-carousel'))
                        return 'ui-runtime'

                    // ── Apollo + GraphQL runtime ────────────────────────────
                    // @apollo/client, @vue/apollo-composable,
                    // zen-observable-ts, zen-observable, optimism,
                    // @wry/equality|context|caches|trie, rehackt,
                    // ts-invariant, symbol-observable
                    if (
                        id.includes('@apollo/') ||
                        id.includes('@vue/apollo') ||
                        id.includes('zen-observable') ||
                        id.includes('/optimism/') ||
                        id.includes('@wry/') ||
                        id.includes('rehackt') ||
                        id.includes('ts-invariant') ||
                        id.includes('symbol-observable')
                    )
                        return 'apollo'

                    // GraphQL language runtime (separate; shared by Apollo
                    // and any codegen artifacts loaded at runtime)
                    if (
                        id.includes('/graphql/') ||
                        id.includes('graphql-tag') ||
                        id.includes('graphql-ws')
                    )
                        return 'graphql'

                    // ── Swiper carousel ─────────────────────────────────────
                    if (id.includes('/swiper/')) return 'swiper'

                    // ── OIDC / authentication ───────────────────────────────
                    if (id.includes('oidc-client-ts') || id.includes('jwt-decode')) return 'oidc'

                    // ── Date utilities ──────────────────────────────────────
                    if (id.includes('date-fns')) return 'date-fns'

                    // ── i18n ────────────────────────────────────────────────
                    if (id.includes('vue3-gettext') || id.includes('/pofile/')) return 'i18n'

                    // ── Misc UI extras ──────────────────────────────────────
                    // vue-easy-lightbox, @vuepic/vue-datepicker, vanilla-colorful
                    if (
                        id.includes('vue-easy-lightbox') ||
                        id.includes('@vuepic/') ||
                        id.includes('vanilla-colorful')
                    )
                        return 'ui-extras'

                    // ── Vue core ecosystem ──────────────────────────────────
                    // vue, vue-router, pinia, vue-demi, @vue/* (compiler, etc.)
                    if (
                        id.includes('/vue/') ||
                        id.includes('/vue-router/') ||
                        id.includes('/pinia/') ||
                        id.includes('vue-demi') ||
                        id.includes('@vue/')
                    )
                        return 'vue-core'
                },
            },
        },
    },
})
