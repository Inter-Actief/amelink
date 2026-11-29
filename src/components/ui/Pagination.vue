<template>
    <!-- The page links only exist once the record count is known, so while the
         query runs the row is boxes of the same size instead: without this the
         buttons assemble themselves in front of the visitor, and on pages that
         hid the bar entirely the footer moved up by its height. -->
    <div
        v-if="loading"
        class="pagination-loading flex h-[4.5rem] items-center justify-center gap-2"
        aria-hidden="true"
    >
        <Skeleton v-for="n in 5" :key="n" height="2.5rem" width="2.5rem" />
        <Skeleton height="2.5rem" width="6rem" />
    </div>
    <Paginator
        v-else
        :first="offset"
        :rows="rows"
        :totalRecords="totalCount"
        :rowsPerPageOptions="rowsPerpageOptions"
        @page="handlePage"
    />
</template>

<script lang="ts" setup>
import Paginator, { type PageState } from 'primevue/paginator'
import Skeleton from 'primevue/skeleton'
import { computed } from 'vue'
import { usePagedList } from '@/composables/pagination'

const props = defineProps<{
    rowsPerPage?: Array<number>
}>()

// Everything else comes from usePagedQuery() in the component that renders this
// list, which is also what keeps the page across a visit to one of the items.
const { pagination, goTo, loading, totalCount } = usePagedList()
const { rows, offset } = pagination

/** Copy, because the prop array must not be mutated. */
const rowsPerpageOptions = computed(() =>
    [...new Set([...(props.rowsPerPage ?? [10, 20, 30, 50]), rows.value])].sort((a, b) => a - b),
)

const handlePage = (e: PageState) => goTo(e.page + 1, e.rows)
</script>
