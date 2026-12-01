<template>
    <div
        class="w-full bg-primary grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-12 text-primary-foreground px-4 py-6 md:py-8"
    >
        <div class="col-span-1 md:col-span-4 md:col-start-2">
            <Logo class="pb-3" />
            <div class="pb-2">{{ $gettext('footer.text') }}</div>
            <div class="align-bottom text-meta">{{ currentYear }} | Inter-Actief</div>
        </div>

        <div class="col-span-1 md:col-span-2">
            <div class="font-bold pb-1">{{ $gettext('Pages') }}</div>
            <div v-for="item in pages" :key="item.name">
                <RouterLink :to="{ name: item.page }" class="link">{{ item.name }}</RouterLink>
            </div>
        </div>

        <div class="col-span-1 md:col-span-2">
            <div class="font-bold pb-1">{{ $gettext('Important information') }}</div>
            <div>
                <a class="link" href="https://privacy.ia.utwente.nl/">{{
                    $gettext('Privacy policy')
                }}</a>
            </div>
            <div>
                <RouterLink :to="{ name: 'contact' }" class="link">{{
                    $gettext('Contact')
                }}</RouterLink>
            </div>
            <div>
                <a class="link" href="https://github.com/Inter-Actief/amelink/issues">
                    {{ $gettext('Report a problem') }}</a
                >
            </div>
            <div>
                <RouterLink
                    to="/about/33/coordinated-vulnerability-disclosure-policy/"
                    class="link"
                >
                    {{ $gettext('CVD Policy') }}</RouterLink
                >
            </div>
        </div>

        <div class="col-span-1 md:col-span-2">
            <div class="font-bold pb-1">{{ $gettext('Contact us') }}</div>
            <div>Zilverling, kamer E208</div>
            <div>Drienerlolaan 5</div>
            <div>7522 NB Enschede</div>
            <div>The Netherlands</div>
        </div>
    </div>
</template>

<script setup lang="ts">
import Logo from '@/components/ui/Logo.vue'
import { useGettext } from 'vue3-gettext'
import { computed } from 'vue'
const { $gettext } = useGettext()
const currentYear = new Date().getFullYear()

const pages = computed(() => [
    {
        name: $gettext('Activities'),
        page: 'activities',
    },
    {
        name: $gettext('News'),
        page: 'news',
    },
    {
        name: $gettext('Publications'),
        page: 'publications',
    },
    {
        name: $gettext('Education'),
        page: 'education',
    },
])
</script>
