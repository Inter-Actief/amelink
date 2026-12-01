<template>
    <Progress
        v-if="isLoading"
        :model-value="null"
        class="fixed left-0 top-0 z-[9999] h-[6px] w-full rounded-none"
    />
    <div>
        <Toaster position="top-right" />
        <Header />
        <Suspense>
            <template #default>
                <Transition name="route-fade" mode="out-in">
                    <RouterView :key="router.currentRoute.value.fullPath" />
                </Transition>
            </template>
            <template #fallback>
                <div class="flex min-h-screen w-full items-center justify-center">
                    <div
                        class="size-[50px] animate-spin rounded-full border-4 border-border border-l-primary"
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
import { ref } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import Header from '@/components/header/Header.vue'
import Footer from '@/components/footer/Footer.vue'
import { Toaster } from '@/components/ui/shadcn/sonner'
import { Progress } from '@/components/ui/shadcn/progress'
import { useLanguageStore } from './stores/languageStore'
import { useThemeStore } from './stores/themeStore'
import LogoSlider from './components/logos/LogoSlider.vue'
import Content from './components/ui/Content.vue'
import { useLoadingStore } from './stores/loadingStore.ts'
import { storeToRefs } from 'pinia'

const languageStore = useLanguageStore()
const themeStore = useThemeStore()
const router = useRouter()
languageStore.loadLanguage()
themeStore.initialiseTheme()

const loading = useLoadingStore()
const { isLoading } = storeToRefs(loading)

// The initial navigation may or may not have finished by the time this component
// is created, so start from the router's own state instead of assuming false.
const viewResolved = ref(router.currentRoute.value.matched.length > 0)
router.beforeEach(() => {
    viewResolved.value = false
})
router.afterEach(() => {
    viewResolved.value = true
})
</script>
