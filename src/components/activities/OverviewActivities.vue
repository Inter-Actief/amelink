<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { activityFacts, markedText } from '@/functions/functions'
import { imageSrc } from '@/composables/util'
import { usePagedQuery } from '@/composables/queries'
import { useLanguageStore } from '@/stores/languageStore'
import Pagination from '@/components/ui/Pagination.vue'
import TileCard from '@/components/ui/TileCard.vue'

const props = defineProps<{ past: boolean; search: string }>()
const language = useLanguageStore()
const now = new Date()
const paging = { rows: props.past ? 20 : 10, rowsPerPage: [10, 20, 30, 50, 100] }
const variables = {
    startDate: props.past ? undefined : now,
    endDate: props.past ? now : undefined,
    ordering: props.past ? 'begin,desc' : 'begin,asc',
    searchEn: language.currentLanguage === 'en' ? props.search || undefined : undefined,
    searchNl: language.currentLanguage === 'nl' ? props.search || undefined : undefined,
}
const { rows, loading, result, query } = usePagedQuery('overviewActivities', {
    ...paging,
    variables: { ...variables, past: props.past },
})

const activities = computed(
    () => result.value?.activities?.results.filter((item) => item != null) ?? [],
)
const descriptions = ref<Record<string, string>>({})
watch(
    activities,
    async (items, _, onCleanup) => {
        let current = true
        onCleanup(() => {
            current = false
        })
        const entries = await Promise.all(
            items.map(async (item) => [
                item.id,
                await markedText(item.promo || item.description || ''),
            ]),
        )
        if (current) descriptions.value = Object.fromEntries(entries)
    },
    { immediate: true },
)
</script>

<template>
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        <template v-if="loading">
            <TileCard
                v-for="i in rows"
                :key="i"
                loading
                facts=""
                aspect="video"
                hide-action
                show-media
            />
        </template>
        <template v-else>
            <TileCard
                v-for="item in activities"
                :key="item.id"
                :title="item.summary ?? ''"
                :facts="activityFacts(item.begin, item.location)"
                :label="
                    item.activityLabel
                        ? {
                              color: item.activityLabel.color,
                              text: item.activityLabel.name ?? '',
                          }
                        : undefined
                "
                aspect="video"
                hide-action
                show-media
                :image="imageSrc(item.imageIcon, false)"
                fit="contain"
                placeholder="/images/placeholder/shape.svg"
            >
                <!-- Stretch the details link across the card so Photos can be
                         a separate, keyboard-accessible link inside the same tile. -->
                <RouterLink
                    :to="{ name: 'singleactivities', params: { id: item.id } }"
                    :aria-label="item.summary || $gettext('Activity')"
                    class="absolute inset-0 z-1 rounded focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                />
                <div
                    v-if="descriptions[item.id]"
                    class="line-clamp-2"
                    v-html="descriptions[item.id]"
                ></div>
                <RouterLink
                    v-if="item.photos?.length"
                    :to="{ name: 'singleactivitiesphotos', params: { id: item.id } }"
                    class="link relative z-2 mt-2 inline-flex text-meta font-semibold text-primary dark:text-foreground"
                >
                    {{ $gettext('Photos') }}
                </RouterLink>
            </TileCard>
        </template>
    </div>
    <p v-if="query.error.value">{{ $gettext('Could not load activities.') }}</p>
    <p v-else-if="!loading && !activities.length">
        {{
            search
                ? $gettext('No activities match these filters.')
                : $gettext('There are no activities yet.')
        }}
    </p>
    <Pagination v-if="activities.length" />
</template>
