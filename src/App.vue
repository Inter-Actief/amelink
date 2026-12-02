<template>
    <ProgressBar
        v-if="isLoading"
        mode="indeterminate"
        class="fixed left-0 top-0 z-[9999] h-[6px] w-full"
    />
    <div>
        <Toast />
        <Header />
        <Suspense>
            <template #default>
                <Transition name="route-fade" mode="out-in">
                    <RouterView :key="viewKey" />
                </Transition>
            </template>
            <template #fallback>
                <div class="flex min-h-screen w-full items-center justify-center">
                    <div
                        class="size-[50px] animate-spin rounded-full border-4 border-[var(--p-content-border-color)] border-l-[var(--p-primary-color)]"
                    />
                </div>
            </template>
        </Suspense>
        <!-- Only rendered once the incoming view exists. Painting these before
             that puts the footer above the fold on a still-empty page and then
             pushes it down when the content arrives, which was the largest
             source of layout shift on every overview page. -->
        <template v-if="viewResolved">
            <Content light v-if="router.currentRoute.value.name != 'home'">
                <LogoSlider />
            </Content>
            <Footer />
        </template>
    </div>
</template>

<script setup lang="ts">
import ProgressBar from 'primevue/progressbar'
import { computed, ref } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import Header from '@/components/header/Header.vue'
import Footer from '@/components/footer/Footer.vue'
import Toast from 'primevue/toast'
import { useLanguageStore } from './stores/languageStore'
import { useThemeStore } from './stores/themeStore'
import LogoSlider from './components/logos/LogoSlider.vue'
import Content from './components/ui/Content.vue'
import { useLoadingStore } from './stores/loadingStore.ts'
import { PAGINATION_PARAMS } from '@/composables/pagination'
import { storeToRefs } from 'pinia'
import { registerToast } from './services/toast.ts'
import { useToast } from 'primevue/usetoast'

const languageStore = useLanguageStore()
const themeStore = useThemeStore()
const router = useRouter()
const route = useRoute()
languageStore.loadLanguage()
themeStore.initialiseTheme()

const loading = useLoadingStore()
const { isLoading } = storeToRefs(loading)

/**
 * What counts as a different view. Where a list stands is left out on purpose:
 * turning a page must not remount the view, which would drop whatever the
 * visitor set up in it (a filter, a search) and fetch the first page on the way.
 */
const viewKey = computed(() => {
    const query = { ...route.query }

    for (const param of PAGINATION_PARAMS) {
        delete query[param]
    }

    return router.resolve({ path: route.path, query, hash: route.hash }).fullPath
})

// The initial navigation may or may not have finished by the time this component
// is created, so start from the router's own state instead of assuming false.
const viewResolved = ref(router.currentRoute.value.matched.length > 0)
router.beforeEach(() => {
    viewResolved.value = false
})
router.afterEach(() => {
    viewResolved.value = true
})

registerToast(useToast())
</script>
