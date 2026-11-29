import { computed, inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/** Query parameters a paginated list writes its place to. */
export const PAGINATION_PARAMS = ['page', 'rows'] as const

const PAGE_PARAM = PAGINATION_PARAMS[0]
const ROWS_PARAM = PAGINATION_PARAMS[1]

const isCount = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value > 0

const readCount = (value: unknown): number | null => {
    const raw = Array.isArray(value) ? value[0] : value

    if (typeof raw !== 'string' || raw.trim() === '') {
        return null
    }

    const parsed = Number(raw)

    return isCount(parsed) ? parsed : null
}

export interface PaginationState {
    /** One-based page number: the same number the URL and the paginator show. */
    page: ComputedRef<number>
    /** Records per page. */
    rows: ComputedRef<number>
    /** Records to skip, which is what a query wants as its `offset`. */
    offset: ComputedRef<number>
    /** Remembers a new place in the list, in the URL of the page. */
    set: (page: number, rows: number) => void
}

/**
 * Where a paginated list stands, kept in the URL query.
 *
 * The URL is what the history is built out of, so the browser's back button, a
 * reload and a copied link all return to the same page for free. The place is
 * replaced into the current entry instead of pushed, so turning pages does not
 * pile up entries to step back through.
 *
 * One paginated list per route: the parameters are not namespaced.
 */
export function usePagination(defaultRows: number): PaginationState {
    const route = useRoute()
    const router = useRouter()

    const rows = computed(() => readCount(route.query[ROWS_PARAM]) ?? defaultRows)
    const page = computed(() => readCount(route.query[PAGE_PARAM]) ?? 1)
    const offset = computed(() => (page.value - 1) * rows.value)

    const set = (nextPage: number, nextRows: number) => {
        const query = { ...route.query }
        delete query[PAGE_PARAM]
        delete query[ROWS_PARAM]

        // The first page and the list's own page size are what the URL says by
        // saying nothing, which keeps a shared link readable.
        if (isCount(nextPage) && nextPage > 1) {
            query[PAGE_PARAM] = String(nextPage)
        }

        const nextRowsValue = isCount(nextRows) ? nextRows : defaultRows

        if (nextRowsValue !== defaultRows) {
            query[ROWS_PARAM] = String(nextRowsValue)
        }

        void router.replace({ query })
    }

    return { page, rows, offset, set }
}

/** Moves the list to a page, fetching it. */
export type PagedGoTo = (page: number, rows: number) => Promise<unknown> | void

/** What a list needs to page itself: where it stands, how to move, what is
 *  loading, and how much there is in total. Handed to `<Pagination>` so call
 *  sites stay empty. */
export interface PagedList {
    pagination: PaginationState
    goTo: PagedGoTo
    loading: Ref<boolean>
    totalCount: ComputedRef<number>
}

const PAGED_LIST: InjectionKey<PagedList> = Symbol('paged list')

/** Used by `usePagedQuery`; not part of the API of a view. */
export const providePagedList = (list: PagedList) => provide(PAGED_LIST, list)

/** The paged list from `usePagedQuery` in an enclosing component. */
export const usePagedList = (): PagedList => {
    const list = inject(PAGED_LIST, null)

    if (!list) {
        throw new Error(
            '<Pagination> needs the list it belongs to: call usePagedQuery() in the component that renders it.',
        )
    }

    return list
}
