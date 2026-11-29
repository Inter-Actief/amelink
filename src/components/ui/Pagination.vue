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
        :rowsPerPageOptions="rowsPerPage"
        @page="handlePage"
    />
</template>

<script lang="ts" setup>
import Paginator, { type PageState } from 'primevue/paginator'
import Skeleton from 'primevue/skeleton'
import { usePagedList } from '@/composables/pagination'

// Everything comes from usePagedQuery() in the component that renders this list
// — the page, the page size, the sizes on offer, the count, the loading flag and
// the move itself — and that is also what keeps the page across a visit to one
// of the items. There is nothing to pass.
const { pagination, goTo, loading, totalCount } = usePagedList()
const { rows, offset, rowsPerPage } = pagination

const handlePage = (e: PageState) => goTo(e.page + 1, e.rows)
</script>
