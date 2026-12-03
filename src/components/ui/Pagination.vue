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
        <Skeleton v-for="n in 5" :key="n" class="size-[2.5rem]" />
        <Skeleton class="h-[3.5rem] w-[6.2rem]" />
    </div>
    <PaginationRoot
        v-else
        class="pagination flex h-[4.5rem] w-full items-center justify-center gap-2"
        :total="totalCount"
        :items-per-page="rows"
        :page="page"
        :sibling-count="1"
        show-edges
        @update:page="goTo($event, rows)"
    >
        <PaginationContent v-slot="{ items }" class="w-auto">
            <PaginationFirst class="size-[2.5rem] px-0" :aria-label="$gettext('First page')">
                <ChevronsLeft class="size-[1.6rem]" aria-hidden="true" />
            </PaginationFirst>
            <PaginationPrevious class="size-[2.5rem] px-0" :aria-label="$gettext('Previous page')">
                <ChevronLeft class="size-[1.6rem]" aria-hidden="true" />
            </PaginationPrevious>

            <template v-for="(item, index) in items" :key="index">
                <PaginationEllipsis v-if="item.type === 'ellipsis'" class="size-[2.5rem]">
                    <MoreHorizontal class="size-[1.6rem]" aria-hidden="true" />
                    <span class="sr-only">{{ $gettext('More pages') }}</span>
                </PaginationEllipsis>
                <PaginationItem
                    v-else
                    :value="item.value"
                    :is-active="item.value === page"
                    class="size-[2.5rem] text-body tabular-nums"
                />
            </template>

            <PaginationNext class="size-[2.5rem] px-0" :aria-label="$gettext('Next page')">
                <ChevronRight class="size-[1.6rem]" aria-hidden="true" />
            </PaginationNext>
            <PaginationLast class="size-[2.5rem] px-0" :aria-label="$gettext('Last page')">
                <ChevronsRight class="size-[1.6rem]" aria-hidden="true" />
            </PaginationLast>
        </PaginationContent>

        <!-- Rows per page: the size of a page is a number to pick, so it is the
             same Select the rest of the UI uses. Sized like the old paginator's
             dropdown (3.5rem tall, 6.2rem wide, field background, input border),
             because a 1rem-tall control in a 2.7rem bar is what made it look
             like a stray label; the word after it says what the number means. -->
        <div v-if="rowsPerPage.length > 1" class="flex items-center gap-2">
            <Select :model-value="String(rows)" @update:model-value="setRows(Number($event))">
                <SelectTrigger
                    class="h-[3.5rem] w-[6.2rem] border-input bg-field px-[0.75rem] py-[0.5rem] text-body dark:bg-field"
                    :aria-label="$gettext('Rows per page')"
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem
                        v-for="size in rowsPerPage"
                        :key="size"
                        :value="String(size)"
                        class="text-body"
                    >
                        {{ size }}
                    </SelectItem>
                </SelectContent>
            </Select>
            <span class="text-meta text-muted-foreground">{{ $gettext('per page') }}</span>
        </div>
    </PaginationRoot>
</template>

<script lang="ts" setup>
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from '@lucide/vue'
import { useGettext } from 'vue3-gettext'
import {
    Pagination as PaginationRoot,
    PaginationContent,
    PaginationEllipsis,
    PaginationFirst,
    PaginationItem,
    PaginationLast,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/shadcn/pagination'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/shadcn/select'
import { Skeleton } from '@/components/ui/shadcn/skeleton'
import { usePagedList } from '@/composables/pagination'

// Everything comes from usePagedQuery() in the component that renders this list
// — the page, the page size, the sizes on offer, the count, the loading flag and
// the move itself — and that is also what keeps the page across a visit to one
// of the items. There is nothing to pass.
const { pagination, goTo, loading, totalCount } = usePagedList()
const { page, rows, offset, rowsPerPage, set } = pagination

const { $gettext } = useGettext()

/** A different page size asks a different question, so the list keeps its place
 *  in the records rather than jumping back to the first page. */
function setRows(next: number) {
    const kept = Math.floor(offset.value / Math.max(1, next)) + 1
    set(kept, next)
}
</script>
