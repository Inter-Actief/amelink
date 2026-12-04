import { useQuery as useApolloQuery, useMutation as useApolloMutation } from '@vue/apollo-composable'
import * as gql from '@/gql/graphql'
import type { ApolloQueryResult, TypedDocumentNode } from '@apollo/client/core/types'
import { apolloClient } from '@/apollo'
import { providePagedList, usePagination } from '@/composables/pagination'
import { ref, watchEffect, type ComputedRef, type Ref, computed } from 'vue'
import type { FieldNode, OperationDefinitionNode } from 'graphql'

/**
 * Query registry
 * Add new queries here once
 */
export const queries = {
    overviewActivities: gql.OverviewActivitiesDocument,
    pastActivities: gql.PastActivitiesDocument,
    photosActivities: gql.PhotosActivitiesDocument,
    upcomingActivities: gql.UpcomingActivitiesDocument,
    overviewNews: gql.OverviewNewsDocument,
    singleNews: gql.SingleNewsDocument,
    pageView: gql.PageViewDocument,
    educationView: gql.EducationViewDocument,
    publicationOverview: gql.PublicationOverviewDocument,
    activitiesSliderCard: gql.ActivitiesSliderCardDocument,
    homepageSlider: gql.HomepageSliderDocument,
    singleActivites: gql.SingleActivitiesDocument,
    committeeOverview: gql.CommitteeOverviewDocument,
    singleCommittee: gql.SingleCommitteeDocument,
    currentUser: gql.CurrentUserDocument,
    frontPageBanners: gql.FrontPageBannersDocument,
    companyCorner: gql.CompanyCornerDocument,
    company: gql.CompanyDocument,
    videos: gql.VideosDocument,
    video: gql.VideoDocument,
    homepage: gql.HomepageDocument
} as const

/**
 * Mutation registry
 */
export const mutations = {
    setLanguage: gql.SetLanguageMutationDocument,
} as const



type VariablesOf<T> = T extends TypedDocumentNode<any, infer V>
    ? V
    : never

type ResultOf<T> = T extends TypedDocumentNode<infer R, any>
    ? R
    : never

/** A query's variables, or a ref of them: a refed set is fetched again when it
 *  changes, which is how a paged list follows the URL. */
type VariablesInput<TKey extends keyof typeof queries> =
    | VariablesOf<(typeof queries)[TKey]>
    | Ref<VariablesOf<(typeof queries)[TKey]>>

/**
 * Fully typed dynamic query composable
 */
export function useQuery<
    TKey extends keyof typeof queries
>(
    key: TKey,
    variables: VariablesInput<TKey>
) {
    if (!queries[key]) {
        throw new Error(`Query "${String(key)}" not found`)
    }

    return useApolloQuery<
        ResultOf<(typeof queries)[TKey]>,
        VariablesOf<(typeof queries)[TKey]>
    >(
        queries[key],
        variables,
        {
            fetchPolicy: 'cache-first',
        }
    )
}

/**
 * The field a query pages — the one top-level selection that asks for a
 * connection's `totalCount`, which is how long the list is. Read from the query
 * document, so it is known before the first response and a result that happens
 * to carry a second connection cannot be mistaken for the list.
 */
const connectionIn = (key: keyof typeof queries) => {
    const [operation] = queries[key].definitions as OperationDefinitionNode[]

    const counted = (operation?.selectionSet.selections ?? [])
        .filter((selection): selection is FieldNode => selection.kind === 'Field')
        .filter((field) =>
            (field.selectionSet?.selections ?? []).some(
                (selection) => selection.kind === 'Field' && selection.name.value === 'totalCount',
            ),
        )

    if (counted.length !== 1) {
        const found =
            counted.length === 0
                ? 'none selecting a totalCount'
                : counted.map((field) => field.name.value).join(' and ')

        throw new Error(
            `usePagedQuery('${key}') needs one connection to count, but the query selects ${found}.`,
        )
    }

    return counted[0].alias?.value ?? counted[0].name.value
}

/** What a paged list needs to know besides the query itself. */
export interface PagedQueryOptions<TKey extends keyof typeof queries> {
    /** Records per page until the visitor picks another size. */
    rows: number
    /** Page sizes on offer. The URL can only ask for one of these. */
    rowsPerPage?: readonly number[]
    /**
     * The query's other variables (a filter, a search, a date). They are not
     * reactive: call `startOver()` with the new ones when they change.
     */
    variables?: Omit<VariablesOf<(typeof queries)[TKey]>, 'limit' | 'offset'>
}

/**
 * A query for a paginated list, wired up in one line.
 *
 * It pages the query (`limit`/`offset` come from `usePagination`, which keeps
 * the visitor's place in the URL) and hands the result to the `<Pagination>`
 * rendered below, so a call site never passes the state, the refetch, the
 * loading flag or the count around:
 *
 * ```ts
 * const { rows, loading, result } = usePagedQuery('videos', { rows: 20 })
 * ```
 *
 * The variables are reactive, so the query follows the URL: turning a page, the
 * back button and a link to the plain path all ask for the records of the page
 * the address bar names.
 */
export function usePagedQuery<
    TKey extends keyof typeof queries
>(
    key: TKey,
    options: PagedQueryOptions<TKey>
) {
    type Variables = VariablesOf<(typeof queries)[TKey]>
    type Filters = Omit<Variables, 'limit' | 'offset'>

    const pagination = usePagination(options.rows, options.rowsPerPage)
    const { page, rows, offset, set } = pagination

    // What the list filters by. The page and the page size are laid over it from
    // the URL, so moving the list asks the query again instead of leaving the
    // records of the previous page on screen.
    const filters = ref({ ...options.variables } as Filters)

    const variables = computed<Variables>(() => ({
        ...filters.value,
        limit: rows.value,
        offset: offset.value,
    }) as Variables)

    const query = useQuery(key, variables)

    const connection = connectionIn(key)

    const totalCount = computed(() => {
        const counted = (query.result.value as Record<string, unknown> | null | undefined)?.[
            connection
        ] as { totalCount?: number | null } | null | undefined

        return counted?.totalCount ?? 0
    })

    const lastPage = computed(() => Math.max(1, Math.ceil(totalCount.value / rows.value)))

    // A page past the end — a shared link to a list that has since shrunk — is
    // worth nothing but an empty grid with no page selected, so the list settles
    // on its last page once the count is in and the URL follows it there.
    watchEffect(() => {
        if (totalCount.value > 0 && page.value > lastPage.value) {
            set(lastPage.value, rows.value)
        }
    })

    /**
     * Moves the list to a page. A new page size keeps the record the visitor was
     * reading instead of the page number, so the same records stay under the
     * pointer, and the number in the URL is derived from where that lands.
     */
    const goTo = (page: number, rowsPerPage: number) => {
        const next = rowsPerPage === rows.value ? page : Math.floor(offset.value / rowsPerPage) + 1
        set(next, rowsPerPage)
    }

    /**
     * The list now holds something else — a filter, a search — so it goes back
     * to the first page, keeping the page size the visitor picked, and asks
     * again with the new variables.
     */
    const startOver = (newVariables: Partial<Filters> = {}) => {
        filters.value = { ...filters.value, ...newVariables } as Filters
        set(1, rows.value)
    }

    providePagedList({ pagination, goTo, loading: query.loading, totalCount })

    return {
        ...pagination,
        goTo,
        startOver,
        query,
        result: query.result,
        loading: query.loading,
        totalCount,
    }
}

async function _useQueryAsync<
    TKey extends keyof typeof queries
>(
    key: TKey,
    variables: VariablesOf<typeof queries[TKey]>
): Promise<ApolloQueryResult<ResultOf<typeof queries[TKey]>>> {
    if (!queries[key]) {
        throw new Error(`Query "${String(key)}" not found`)
    }

    return apolloClient.query<ResultOf<typeof queries[TKey]>, VariablesOf<typeof queries[TKey]>>({
        query: queries[key],
        variables,
        fetchPolicy: 'cache-first',
    })
}

/**
 * Uses a query async and wraps result objects to include refetch
 * @param key The query to use
 * @param variables The variables of the query
 * @returns Apollo object
 */
export async function useQueryAsync<TKey extends keyof typeof queries>
(
    key: TKey,
    variables: VariablesOf<typeof queries[TKey]>
): Promise<{
    result: ComputedRef<ResultOf<typeof queries[TKey]> | null>
    loading: Ref<boolean>
    error: Ref<Error | null>
    refetch: (newVariables: VariablesOf<typeof queries[TKey]>) => Promise<void>
}> {
    const result = ref<ResultOf<typeof queries[TKey]> | null>(null)
    const loading = ref(true)
    const error = ref<Error | null>(null)

    const refetch = async (newVariables: VariablesOf<typeof queries[TKey]>) => {
        loading.value = true
        try {
            const response = await _useQueryAsync(key, newVariables)
            result.value = response.data
            error.value = null
        } catch (err) {
            error.value = err as Error
        } finally {
            loading.value = false
        }
    }

    // Initial fetch
    await refetch(variables)

    return {
        result: computed(() => result.value),
        loading,
        error,
        refetch,
    }
}

export function useMutation<
    TKey extends keyof typeof mutations
>(key: TKey) {
    if (!mutations[key]) {
        throw new Error(`Query "${String(key)}" not found`)
    }

    return useApolloMutation(mutations[key])
}
