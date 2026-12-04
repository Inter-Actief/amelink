import {
    computed,
    inject,
    provide,
    ref,
    watch,
    watchEffect,
    type ComputedRef,
    type InjectionKey,
    type Ref,
} from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'

/** Query parameters a paginated list writes its place to. */
export const PAGINATION_PARAMS = ['page', 'rows'] as const

const PAGE_PARAM = PAGINATION_PARAMS[0]
const ROWS_PARAM = PAGINATION_PARAMS[1]

/** Page sizes a list offers when it does not say otherwise. */
export const PAGE_SIZES = [10, 20, 30, 50] as const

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
    page: Ref<number>
    /** Records per page. */
    rows: Ref<number>
    /** Records to skip, which is what a query wants as its `offset`. */
    offset: ComputedRef<number>
    /** Page sizes on offer: the list's own default plus what it accepts. */
    rowsPerPage: ComputedRef<number[]>
    /** Remembers a new place in the list; the URL follows. */
    set: (page: number, rows: number) => void
}

/**
 * Where a paginated list stands, kept in the URL query.
 *
 * The URL is what the history is built out of, so the browser's back button, a
 * reload and a copied link all return to the same page for free. It is also the
 * input: a navigation that changes the page is a change of the list, which the
 * query follows. The place is replaced into the current entry instead of pushed,
 * so turning pages does not pile up entries to step back through.
 *
 * One paginated list per route: the parameters are not namespaced.
 */
export function usePagination(
    defaultRows: number,
    offeredRows: readonly number[] = PAGE_SIZES,
): PaginationState {
    const route = useRoute()
    const router = useRouter()

    // A list's own default is always one of the sizes it offers, so a page size
    // that came back from the URL can be handed straight to the paginator.
    const sizes = computed(() => [...new Set([defaultRows, ...offeredRows])].sort((a, b) => a - b))

    const readPage = () => readCount(route.query[PAGE_PARAM]) ?? 1

    const readRows = () => {
        const wanted = readCount(route.query[ROWS_PARAM])

        if (wanted === null) {
            return defaultRows
        }

        // A size the list does not offer cannot be honoured, so the offered size
        // above it is used instead: `?rows=500` is a page of the list, not the
        // whole collection in one go.
        return sizes.value.find((size) => size >= wanted) ?? sizes.value[sizes.value.length - 1]
    }

    const page = ref(readPage())
    const rows = ref(readRows())
    const offset = computed(() => (page.value - 1) * rows.value)

    // The URL is where the list stands, so a navigation that moves it — the back
    // button, a menu link to the plain path — comes in through here and the
    // query follows. Writes made by this composable land on the values the URL
    // already has, so they change nothing on the way back.
    watch(
        () => [route.query[PAGE_PARAM], route.query[ROWS_PARAM]],
        () => {
            page.value = readPage()
            rows.value = readRows()
        },
    )

    /** The paging parameters for a place: what saying nothing already means is
     *  left out, which keeps a shared link readable. */
    const place = (atPage: number, atRows: number) => {
        const query: Record<string, string> = {}

        if (atPage > 1) {
            query[PAGE_PARAM] = String(atPage)
        }

        if (atRows !== defaultRows) {
            query[ROWS_PARAM] = String(atRows)
        }

        return query
    }

    /** The paging parameters as the address bar has them. */
    const written = () => {
        const query: Record<string, string> = {}

        for (const param of PAGINATION_PARAMS) {
            const value = route.query[param]

            if (value !== undefined) {
                query[param] = Array.isArray(value) ? value.join(',') : (value ?? '')
            }
        }

        return query
    }

    const set = (nextPage: number, nextRows: number) => {
        rows.value = isCount(nextRows) ? nextRows : defaultRows
        page.value = isCount(nextPage) ? nextPage : 1
    }

    // The URL follows the list, and only says what can be read back into it: the
    // first page and the list's own page size are left out, and a value the list
    // cannot use (`?page=abc`, `?page=0`, `?rows=500`) is replaced by the one it
    // resolves to instead of being left in the address bar to lie.
    watchEffect(() => {
        const wanted = place(page.value, rows.value)

        if (JSON.stringify(wanted) === JSON.stringify(written())) {
            return
        }

        const query: LocationQueryRaw = { ...route.query }

        for (const param of PAGINATION_PARAMS) {
            delete query[param]
        }

        void router.replace({ query: { ...query, ...wanted } })
    })

    return { page, rows, offset, rowsPerPage: sizes, set }
}

/** Moves the list to a page; the query follows the URL. */
export type PagedGoTo = (page: number, rows: number) => void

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
