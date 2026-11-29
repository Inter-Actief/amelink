<script setup lang="ts">
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import Column from 'primevue/column'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { formattedDataShort } from '@/functions/functions.ts'
import { useGettext } from 'vue3-gettext'
import { Camera, Search, X } from '@lucide/vue'
import { usePagedQuery } from '@/composables/queries'
import PastActivitiesPlaceholder from '../placeholder/PastActivitiesPlaceholder.vue'

const { $gettext } = useGettext()
const searchQuery = ref('')

// The table pages itself, so it drives the list instead of <Pagination>.
const { rows, rowsPerPage, offset, goTo, startOver, loading, totalCount, result } = usePagedQuery(
    'pastActivities',
    {
        rows: 20,
        rowsPerPage: [10, 20, 30, 50, 100],
        variables: {
            endDate: new Date(),
            search: searchQuery.value.trim(),
        },
    },
)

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

const onPage = (event: DataTablePageEvent) => goTo(event.page + 1, event.rows)
</script>

<template>
    <!-- Search is a toolbar of the table itself: full width, flush against the
         header row so the two read as one surface. Focus is shown by a faint
         filled background and by the magnifier turning primary. -->
    <div
        role="search"
        class="group flex items-center gap-2 bg-[var(--p-content-background,#fff)] px-4 transition-colors focus-within:bg-[var(--p-form-field-filled-focus-background,#f8fafc)]"
    >
        <Search
            class="size-7 shrink-0 text-[var(--p-text-muted-color,#64748b)] transition-colors group-focus-within:text-primary"
            aria-hidden="true"
        />
        <input
            v-model="searchQuery"
            type="search"
            autocomplete="off"
            :aria-label="$gettext('Zoek activiteiten')"
            :placeholder="$gettext('Zoek activiteiten')"
            class="w-full min-w-0 bg-transparent py-2.5 text-body text-[var(--p-text-color,#1e1e1e)] outline-none placeholder:text-[var(--p-text-muted-color,#64748b)]"
        />
        <button
            v-if="searchQuery"
            type="button"
            :aria-label="$gettext('Clear search')"
            class="grid size-9 shrink-0 place-items-center rounded-full text-[var(--p-text-muted-color,#64748b)] transition-colors hover:bg-[var(--p-content-hover-background,#f1f5f9)] hover:text-[var(--p-text-color,#1e1e1e)]"
            @click="searchQuery = ''"
        >
            <X class="size-6" aria-hidden="true" />
        </button>
    </div>

    <!-- Past activites placeholder only show on first load, changing pagination activates dataTable loading -->
    <PastActivitiesPlaceholder v-if="loading && !queryItems" />
    <!-- v-model:filters="filters"  -->
    <DataTable
        filterDisplay="menu"
        :loading="loading"
        size="large"
        stripedRows
        v-if="queryItems"
        :value="queryItems"
        paginator
        :first="offset"
        :rows="rows"
        :totalRecords="totalCount"
        lazy
        @page="onPage"
        :rowsPerPageOptions="rowsPerPage"
    >
        <Column field="startDate" :header="$gettext('Date')" style="width: 15%" class="font-mono">
        </Column>

        <Column field="summary" :header="$gettext('Activity')">
            <template #body="props">
                <RouterLink :to="{ name: 'singleactivities', params: { id: props.data.id } }">
                    <span class="link">{{ props.data.summary }}</span>
                </RouterLink>
            </template>
        </Column>

        <Column field="hasPhotos" style="width: 10%">
            <template #header>
                <Camera />
            </template>

            <template #body="props">
                <div v-if="props.data.hasPhotos">
                    <RouterLink
                        :to="{ name: 'singleactivitiesphotos', params: { id: props.data.id } }"
                    >
                        <span class="link">{{ $gettext('Photos') }}</span>
                    </RouterLink>
                </div>
            </template>
        </Column>
    </DataTable>
</template>

<style scoped>
/* The clear affordance is the X button, not the browser's own cancel icon. */
input[type='search']::-webkit-search-cancel-button {
    appearance: none;
}
</style>
