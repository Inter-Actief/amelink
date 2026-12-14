import {
    createRouter,
    createWebHistory,
    type LocationQuery,
    type RouteLocationNormalizedLoaded,
} from 'vue-router'
import { useOidcStore } from '@/stores/oidcStore'
import HomePage from '@/views/pages/HomeView.vue'
import Page from '@/views/pages/PageView.vue'
import SingleNews from '@/views/news/SingleNews.vue'
import SingleActivities from '@/views/activities/SingleActivites.vue'
import ActivitiesPhotosView from '@/views/activities/ActivitiesPhotosView.vue'
import SingleCommittee from '@/views/committees/SingleCommitteeView.vue'
import { useLoadingStore } from '@/stores/loadingStore'
import { PAGINATION_PARAMS } from '@/composables/pagination'

/** The query of a location, without the part that says where a list stands. */
const withoutPaging = (query: LocationQuery): LocationQuery =>
    Object.fromEntries(
        Object.entries(query).filter(
            ([key]) => !(PAGINATION_PARAMS as readonly string[]).includes(key),
        ),
    )

const sameQuery = (a: LocationQuery, b: LocationQuery) => {
    const keys = Object.keys(a)

    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => JSON.stringify(a[key]) === JSON.stringify(b[key]))
    )
}

/** True when the only thing that changed is the page of the list on screen. */
const isPagingOnly = (to: RouteLocationNormalizedLoaded, from: RouteLocationNormalizedLoaded) =>
    to.path === from.path &&
    to.hash === from.hash &&
    sameQuery(withoutPaging(to.query), withoutPaging(from.query))

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    scrollBehavior(to, from, savedPosition) {
        if (savedPosition) {
            return savedPosition
        } else if (isPagingOnly(to, from) || (to.name === 'activities' && from.name === to.name)) {
            // Turning a page replaces the query of the list the visitor is
            // already looking at; it must not send them back to the top of it.
            return false
        } else {
            return { top: 0, behavior: 'smooth' }
        }
    },
    routes: [
        {
            path: '/',
            name: 'home',
            component: HomePage,
            props: true,
        },
        {
            path: '/about/:id/:slug',
            name: 'page',
            component: Page,
            props: true,
        },
        {
            path: '/news',
            name: 'news',
            component: () => import('@/views/news/NewsView.vue'),
            props: true,
        },
        {
            path: '/news/:id',
            name: 'singlenews',
            component: SingleNews,
            props: true,
        },
        {
            path: '/contact',
            name: 'contact',
            component: () => import('@/views/pages/PageView.vue'),
            props: {
                id: '7',
                slug: 'contact',
            },
        },
        {
            path: '/activities',
            name: 'activities',
            component: () => import('@/views/activities/ActivitiesView.vue'),
            props: true,
        },
        {
            path: '/activities/:id',
            name: 'singleactivities',
            component: SingleActivities,
            props: true,
        },
        {
            path: '/activities/:id/photos',
            name: 'singleactivitiesphotos',
            component: ActivitiesPhotosView,
            props: true,
        },
        {
            path: '/education/',
            name: 'education',
            component: () => import('@/views/pages/EducationView.vue'),
        },
        {
            path: '/search',
            name: 'search',
            component: () => import('@/views/pages/SearchView.vue'),
            props: (route) => ({
                search: route.query.search,
            }),
        },
        {
            path: '/publications',
            name: 'publications',
            component: () => import('@/views/pages/PublicationView.vue'),
        },
        {
            path: '/companies',
            name: 'companies',
            component: () => import('@/views/companies/CompaniesView.vue'),
        },
        {
            path: '/companies/:slug',
            name: 'singlecompany',
            component: () => import('@/views/companies/CompanyView.vue'),
            props: true,
        },
        {
            path: '/videos',
            name: 'videos',
            component: () => import('@/views/videos/VideosView.vue'),
        },
        {
            path: '/videos/:type/:id',
            name: 'singlevideo',
            component: () => import('@/views/videos/VideoView.vue'),
            props: true,
        },
        {
            path: '/committees',
            name: 'committees',
            component: () => import('@/views/committees/CommitteesView.vue'),
        },
        {
            path: '/committees/:id/:slug',
            name: 'singlecommittee',
            component: SingleCommittee,
            props: true,
        },
        {
            path: '/auth/state',
            name: 'authstate',
            component: () => import('@/views/pages/StateView.vue'),
        },
        {
            path: '/auth/callback',
            name: 'authcallback',
            component: { template: '<div></div>' },
            beforeEnter: async (to, from, next) => {
                const oidcStore = useOidcStore()
                try {
                    await oidcStore.handleCallback()
                    next('/')
                } catch (error) {
                    console.error('Auth callback failed:', error)
                    next('/')
                }
            },
        },
        {
            path: '/:path(.*)*',
            name: 'notfound',
            component: () => import('@/views/404.vue'),
        },
    ],
})

router.beforeEach((to, from, next) => {
    // skip auth checks on callback route to avoid interfering with OIDC state
    if (to.name === 'authcallback') {
        next()
        return
    }

    // Check if need to redirect to old.ia if loggedin
    if (import.meta.env.VITE_REDIRECT_LOGGEDIN) {
        const oidcStore = useOidcStore()
        if (oidcStore.isAuthenticated) {
            window.location.href =
                import.meta.env.VITE_REDIRECT_LOGGEDIN + to.fullPath.toLocaleLowerCase()
            return
        }
    }

    next()
})

router.afterEach(() => {
    const loading = useLoadingStore()
    // After route completes, reset any orphaned state after a small delay
    setTimeout(() => {
        if (loading.activeRequests > 0) {
            console.warn(`Stale loading state detected: ${loading.activeRequests} active requests`)
            loading.reset()
        }
    }, 3000) // 3 second timeout for all queries to complete
})

export default router
