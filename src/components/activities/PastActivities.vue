<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { formattedDataShort } from '@/functions/functions.ts'
import { useGettext } from 'vue3-gettext'
import { Camera, Search, X } from '@lucide/vue'
import { usePagedQuery } from '@/composables/queries'
import PastActivitiesPlaceholder from '../placeholder/PastActivitiesPlaceholder.vue'
import Pagination from '../ui/Pagination.vue'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/shadcn/table'

const { $gettext } = useGettext()
const searchQuery = ref('')

// The table has no pager of its own, so <Pagination> drives the list: the page
// and the page size live in the URL, and the query follows them.
const { loading, startOver, result } = usePagedQuery('pastActivities', {
    rows: 20,
    rowsPerPage: [10, 20, 30, 50, 100],
    variables: {
        endDate: new Date(),
        search: searchQuery.value.trim(),
    },
})

const queryItems = computed(() =>
    result.value?.activities?.results.map((r) => ({
        id: r?.id,
        description: r?.description,
        startDate: formattedDataShort(r?.begin),
        summary: r?.summary,
        hasPhotos: r?.photos == undefined ? false : r?.photos.length > 0,
    })),
)

// Typing should not fire a request per keystroke, and a new search always
// starts over from the first page.
let debounce: ReturnType<typeof setTimeout> | undefined
watch(searchQuery, (value) => {
    clearTimeout(debounce)
    debounce = setTimeout(() => startOver({ endDate: new Date(), search: value.trim() }), 300)
})

onBeforeUnmount(() => clearTimeout(debounce))
</script>

<template>
    <!-- Search is a toolbar of the table itself: full width, flush against the
         header row so the two read as one surface. Focus is shown by a faint
         filled background and by the magnifier turning primary. -->
    <div
        role="search"
        class="group flex items-center gap-2 bg-card px-4 transition-colors focus-within:bg-field-focus"
    >
        <Search
            class="size-7 shrink-0 text-muted-foreground transition-colors group-focus-within:text-primary"
            aria-hidden="true"
        />
        <input
            v-model="searchQuery"
            type="search"
            autocomplete="off"
            :aria-label="$gettext('Zoek activiteiten')"
            :placeholder="$gettext('Zoek activiteiten')"
            class="w-full min-w-0 bg-transparent py-2.5 text-body text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button
            v-if="searchQuery"
            type="button"
            :aria-label="$gettext('Clear search')"
            class="grid size-9 shrink-0 place-items-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            @click="searchQuery = ''"
        >
            <X class="size-6" aria-hidden="true" />
        </button>
    </div>

    <!-- Past activites placeholder only show on first load, changing pagination activates the table's own loading state -->
    <PastActivitiesPlaceholder v-if="loading && !queryItems" />
    <template v-else-if="queryItems">
        <Table>
            <TableHeader>
                <TableRow class="border-0 bg-primary hover:bg-primary">
                    <TableHead
                        class="w-[15%] px-4 py-2 text-meta font-bold text-primary-foreground"
                    >
                        {{ $gettext('Date') }}
                    </TableHead>
                    <TableHead class="px-4 py-2 text-meta font-bold text-primary-foreground">
                        {{ $gettext('Activity') }}
                    </TableHead>
                    <TableHead class="w-[10%] px-4 py-2 text-primary-foreground">
                        <Camera aria-hidden="true" />
                        <span class="sr-only">{{ $gettext('Photos') }}</span>
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow
                    v-for="row in queryItems"
                    :key="row.id"
                    class="border-0 odd:bg-page-highlight hover:bg-page-row-hover"
                >
                    <TableCell class="px-4 py-4 whitespace-normal font-mono text-meta tabular-nums">
                        {{ row.startDate }}
                    </TableCell>
                    <TableCell class="px-4 py-4 whitespace-normal">
                        <RouterLink :to="{ name: 'singleactivities', params: { id: row.id } }">
                            <span class="link">{{ row.summary }}</span>
                        </RouterLink>
                    </TableCell>
                    <TableCell class="px-4 py-4 whitespace-normal">
                        <div v-if="row.hasPhotos">
                            <RouterLink
                                :to="{ name: 'singleactivitiesphotos', params: { id: row.id } }"
                            >
                                <span class="link">{{ $gettext('Photos') }}</span>
                            </RouterLink>
                        </div>
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>

        <Pagination />
    </template>
</template>

<style scoped>
/* The clear affordance is the X button, not the browser's own cancel icon. */
input[type='search']::-webkit-search-cancel-button {
    appearance: none;
}
</style>
