<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Funnel, Search, X } from '@lucide/vue'
import { useOidcStore } from '@/stores/oidcStore'
import OverviewActivities from '@/components/activities/OverviewActivities.vue'
import Content from '@/components/ui/Content.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import { Button } from '@/components/ui/shadcn/button'
import {
    ComboboxAnchor,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxPortal,
    ComboboxRoot,
} from 'reka-ui'
import { refDebounced } from '@vueuse/core'
import { useGettext } from 'vue3-gettext'
import { useLanguageStore } from '@/stores/languageStore'

const route = useRoute()
const { $gettext } = useGettext()
const language = useLanguageStore()
const auth = useOidcStore()
const past = computed(() => route.query.period === 'past')
// Preview controls only: keep selections local until the API supports filtering.
const selectedLabels = ref<string[]>([])
const suggestionsOpen = ref(false)
const open = ref(false)
const mine = ref(false)
const optionsExpanded = ref(false)
const labels = computed(() => [
    { value: 'education', name: $gettext('Education activities') },
    { value: 'career', name: $gettext('Career activities') },
    { value: 'company', name: $gettext('Company activities') },
    { value: 'general', name: $gettext('General') },
    { value: 'social', name: $gettext('Social') },
    { value: 'gaming', name: $gettext('Gaming') },
])
const search = ref('')
const availableLabels = computed(() =>
    labels.value.filter(({ value }) => !selectedLabels.value.includes(value)),
)
const chips = computed(() =>
    labels.value.filter(({ value }) => selectedLabels.value.includes(value)),
)
const term = refDebounced(search, 300)
</script>

<template>
    <Content>
        <SectionCard :name="$gettext('Activities')">
            <template #info>
                <nav
                    :aria-label="$gettext('Activities')"
                    class="inline-flex rounded border border-border bg-card p-1 text-foreground"
                >
                    <Button as-child :variant="past ? 'ghost' : 'default'" class="h-auto py-3">
                        <RouterLink
                            :to="{ name: 'activities', query: { rows: route.query.rows } }"
                            :aria-current="!past ? 'page' : null"
                        >
                            {{ $gettext('Upcoming') }}
                        </RouterLink>
                    </Button>
                    <Button as-child :variant="past ? 'default' : 'ghost'" class="h-auto py-3">
                        <RouterLink
                            :to="{
                                name: 'activities',
                                query: { period: 'past', rows: route.query.rows },
                            }"
                            :aria-current="past ? 'page' : null"
                        >
                            {{ $gettext('Past') }}
                        </RouterLink>
                    </Button>
                </nav>
            </template>
            <template #content>
                <div class="mb-4 flex items-stretch gap-3">
                    <label
                        class="flex min-w-0 flex-1 items-center gap-2 rounded border border-input bg-card px-4 focus-within:ring-2 focus-within:ring-ring"
                    >
                        <Search class="size-7 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <input
                            v-model="search"
                            type="search"
                            :aria-label="$gettext('Zoek activiteiten')"
                            :placeholder="$gettext('Zoek activiteiten')"
                            class="w-full min-w-0 bg-transparent py-3 text-body outline-none"
                        />
                    </label>
                    <Button
                        :variant="
                            optionsExpanded ||
                            selectedLabels.length ||
                            (auth.isAuthenticated && mine) ||
                            open
                                ? 'default'
                                : 'outline'
                        "
                        size="icon"
                        class="h-auto w-14 aspect-square"
                        :aria-label="
                            optionsExpanded
                                ? $gettext('Hide options')
                                : $gettext('Show all options')
                        "
                        :title="
                            optionsExpanded
                                ? $gettext('Hide options')
                                : $gettext('Show all options')
                        "
                        aria-controls="activity-options"
                        :aria-expanded="optionsExpanded"
                        @click="optionsExpanded = !optionsExpanded"
                    >
                        <Funnel class="size-7" aria-hidden="true" />
                    </Button>
                </div>
                <div
                    v-show="optionsExpanded || chips.length"
                    class="mb-4 flex flex-wrap items-center gap-3"
                >
                    <div id="activity-options" v-show="optionsExpanded" class="contents">
                        <div
                            class="inline-flex flex-wrap gap-1 rounded border border-border bg-card p-1"
                        >
                            <Button
                                :variant="open ? 'default' : 'ghost'"
                                :aria-pressed="open"
                                class="h-auto py-3"
                                @click="open = !open"
                                >{{ $gettext('Open enrollment') }}</Button
                            >
                            <Button
                                v-if="auth.isAuthenticated"
                                :variant="mine ? 'default' : 'ghost'"
                                :aria-pressed="mine"
                                class="h-auto py-3"
                                @click="mine = !mine"
                                >{{ $gettext('My enrollments') }}</Button
                            >
                        </div>
                        <ComboboxRoot
                            v-model="selectedLabels"
                            v-model:open="suggestionsOpen"
                            multiple
                            open-on-focus
                            open-on-click
                            @update:model-value="suggestionsOpen = false"
                        >
                            <ComboboxAnchor>
                                <ComboboxInput
                                    :aria-label="$gettext('Activity label')"
                                    :placeholder="$gettext('Add an activity label')"
                                    class="max-w-full rounded border border-input bg-card px-4 py-3 text-body focus-visible:outline-ring"
                                />
                            </ComboboxAnchor>
                            <ComboboxPortal>
                                <ComboboxContent
                                    position="popper"
                                    align="start"
                                    :side-offset="4"
                                    class="z-50 min-w-[var(--reka-combobox-trigger-width)] rounded border border-border bg-popover p-1 text-popover-foreground shadow-md"
                                >
                                    <ComboboxEmpty
                                        class="px-3 py-2 text-meta text-muted-foreground"
                                        >{{ $gettext('No matching labels') }}</ComboboxEmpty
                                    >
                                    <ComboboxItem
                                        v-for="option in availableLabels"
                                        :key="option.value"
                                        :value="option.value"
                                        :text-value="option.name"
                                        class="cursor-pointer rounded px-3 py-2 text-body data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                                    >
                                        {{ option.name }}
                                    </ComboboxItem>
                                </ComboboxContent>
                            </ComboboxPortal>
                        </ComboboxRoot>
                    </div>
                    <ul
                        v-if="chips.length"
                        :aria-label="$gettext('Activity label')"
                        role="list"
                        class="contents"
                    >
                        <li
                            v-for="(chip, index) in chips"
                            :key="chip.value"
                            :class="{
                                'relative ml-3 before:absolute before:-left-3 before:h-8 before:border-l before:border-border':
                                    optionsExpanded && index === 0,
                            }"
                            class="inline-flex items-center gap-1 rounded-full bg-primary pl-4 pr-1 text-meta text-primary-foreground"
                        >
                            {{ chip.name }}
                            <button
                                type="button"
                                class="grid size-10 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-current"
                                :aria-label="$gettext('Remove %{label}', { label: chip.name })"
                                @click="
                                    selectedLabels = selectedLabels.filter(
                                        (value) => value !== chip.value,
                                    )
                                "
                            >
                                <X class="size-6" aria-hidden="true" />
                            </button>
                        </li>
                    </ul>
                </div>
                <OverviewActivities
                    :key="JSON.stringify([past, term.trim(), language.currentLanguage])"
                    :past="past"
                    :search="term.trim()"
                />
            </template>
        </SectionCard>
    </Content>
</template>
