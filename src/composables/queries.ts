import { useQuery as useApolloQuery, useMutation as useApolloMutation } from '@vue/apollo-composable'
import * as gql from '@/gql/graphql'
import type { ApolloQueryResult, TypedDocumentNode } from '@apollo/client/core/types'
import { apolloClient } from '@/apollo'
import { providePagedList, usePagination } from '@/composables/pagination'
import { ref, type ComputedRef, type Ref, computed } from 'vue'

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

/**
 * Fully typed dynamic query composable
 */
export function useQuery<
    TKey extends keyof typeof queries
>(
    key: TKey,
    variables: VariablesOf<(typeof queries)[TKey]>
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
 * The number of records behind a paged query, taken from the connection in its
 * result: the one field that carries a `totalCount`. A result with more than one
 * connection is ambiguous: the first one wins.
 */
const totalCountIn = (result: unknown): number => {
    if (!result || typeof result !== 'object') {
        return 0
    }

    for (const field of Object.values(result as Record<string, unknown>)) {
        const count = (field as { totalCount?: unknown } | null)?.totalCount

        if (typeof count === 'number') {
            return count
        }
    }

    return 0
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
 * const { rows, loading, result } = usePagedQuery('videos', 20)
 * ```
 *
 * Pass the query's other variables as the third argument. They are not
 * reactive: call `startOver()` with the new ones when they change.
 */
export function usePagedQuery<
    TKey extends keyof typeof queries
>(
    key: TKey,
    defaultRows: number,
    variables?: Omit<VariablesOf<(typeof queries)[TKey]>, 'limit' | 'offset'>
) {
    type Variables = Partial<VariablesOf<(typeof queries)[TKey]>>

    const pagination = usePagination(defaultRows)
    const { rows, offset, set } = pagination

    const query = useQuery(key, {
        ...variables,
        limit: rows.value,
        offset: offset.value,
    } as VariablesOf<(typeof queries)[TKey]>)

    const totalCount = computed(() => totalCountIn(query.result.value))

    // The query's own variables stay in play: whatever a list asks for next is
    // merged into them, and Apollo keeps the rest.
    const refetch = query.refetch as unknown as (
        newVariables: Record<string, unknown>
    ) => Promise<unknown> | void

    /**
     * Moves the list to a page. A new page size keeps the record the visitor was
     * reading instead of the page number, so the same records stay under the
     * pointer, and the number in the URL is derived from where that lands.
     */
    const goTo = (page: number, rowsPerPage: number) => {
        const next = rowsPerPage === rows.value ? page : Math.floor(offset.value / rowsPerPage) + 1
        set(next, rowsPerPage)

        return refetch({ limit: rowsPerPage, offset: (next - 1) * rowsPerPage })
    }

    /**
     * The list now holds something else — a filter, a search — so it goes back
     * to the first page, keeping the page size the visitor picked, and fetches
     * with the new variables.
     */
    const startOver = (newVariables: Variables = {}) => {
        set(1, rows.value)

        return refetch({ limit: rows.value, offset: 0, ...newVariables })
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
