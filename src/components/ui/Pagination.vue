<template>
    <!-- The page links only exist once the record count is known, so while the
         query runs the row is boxes of the same size instead: without this the
         buttons assemble themselves in front of the visitor, and on pages that
         hid the bar entirely the footer moved up by its height. -->
    <div
        v-if="props.loading"
        class="pagination-loading flex h-[4.5rem] items-center justify-center gap-2"
        aria-hidden="true"
    >
        <Skeleton v-for="n in 5" :key="n" class="size-[2.5rem]" />
        <Skeleton class="h-[3.5rem] w-[6.2rem]" />
    </div>
    <PaginationRoot
        v-else
        class="pagination flex h-[4.5rem] w-full items-center justify-center gap-2"
        :total="props.totalCount"
        :items-per-page="limit"
        :page="page + 1"
        :sibling-count="1"
        show-edges
        @update:page="goTo($event - 1)"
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
                    :is-active="item.value === page + 1"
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
        <div v-if="rowsPerpageOptions.length > 1" class="flex items-center gap-2">
            <Select :model-value="String(limit)" @update:model-value="setRows(Number($event))">
                <SelectTrigger
                    class="h-[3.5rem] w-[6.2rem] border-input bg-field px-[0.75rem] py-[0.5rem] text-body dark:bg-field"
                    :aria-label="$gettext('Rows per page')"
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem
                        v-for="rows in rowsPerpageOptions"
                        :key="rows"
                        :value="String(rows)"
                        class="text-body"
                    >
                        {{ rows }}
                    </SelectItem>
                </SelectContent>
            </Select>
            <span class="text-meta text-muted-foreground">{{ $gettext('per page') }}</span>
        </div>
    </PaginationRoot>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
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

type RefetchFunction = (params: {
    limit: number
    offset: number
    page?: number
}) => Promise<any> | void

const props = defineProps<{
    totalCount: number
    limit: number
    rowsPerPage?: Array<number>
    refetch: RefetchFunction
    /** Passed explicitly at every call site: the query spread next to it hands
     *  over the ref that holds it, not the value. */
    loading?: boolean
}>()

const emit = defineEmits<{
    'update:rows': [rows: number]
}>()

const { $gettext } = useGettext()

const limit = ref(props.limit)
const page = ref(0)

/** Copy, because the prop array must not be mutated. */
const rowsPerpageOptions = [
    ...new Set([...(props.rowsPerPage ?? [10, 20, 30, 50]), limit.value]),
].sort((a, b) => a - b)

const pageCount = computed(() =>
    Math.max(1, Math.ceil(props.totalCount / Math.max(1, limit.value))),
)

/** A smaller result set (a new filter) must not leave the visitor on a page
 *  that no longer exists. */
watch(
    () => props.totalCount,
    () => {
        page.value = Math.min(page.value, pageCount.value - 1)
    },
)

function goTo(next: number) {
    const target = Math.min(Math.max(0, next), pageCount.value - 1)

    if (target === page.value) {
        return
    }

    page.value = target
    props.refetch({ limit: limit.value, offset: limit.value * target })
}

function setRows(rows: number) {
    if (rows === limit.value) {
        return
    }

    // Watch will refetch
    limit.value = rows
    page.value = 0
    emit('update:rows', rows)
    props.refetch({ limit: rows, offset: 0 })
}
</script>
