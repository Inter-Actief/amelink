<template>
    <!--
        One deck: logo, menu and account actions on a single 64px bar that stays
        on screen while scrolling. Below 1280px the menu moves into the drawer and
        the bar keeps the logo, the primary action and the account button, because
        ten labels plus the actions need roughly the full content width.
    -->
    <header
        class="sticky top-0 z-40 text-primary-foreground"
        :class="{
            'bg-primary': mode != 'staging',
            'bg-hazard-staging': mode == 'staging',
        }"
    >
        <!-- One bar for every screen at md and up; the menu drops into the
             drawer when ten labels plus the actions no longer fit. -->
        <div
            class="mx-auto hidden h-[64px] w-full max-w-[var(--content-max-width)] items-center gap-3 px-6 md:flex md:px-10"
        >
            <Logo class="shrink-0 [&_svg]:h-[3.2rem] [&_svg]:w-auto" />

            <!-- A section with children becomes a `NavigationMenuTrigger`; the
                 primitive owns open/close (hover, click, Escape, outside click,
                 arrow keys) and the one shared panel under the bar. -->
            <NavigationMenu
                class="hidden h-full min-w-0 flex-1 min-[1280px]:flex"
                :delay-duration="120"
                :skip-delay-duration="250"
                :aria-label="$gettext('Main')"
            >
                <NavigationMenuList class="h-full items-center gap-4">
                    <NavigationMenuItem
                        v-for="item in menu"
                        :key="item.labelKey"
                        class="flex h-full items-center"
                    >
                        <RouterLink
                            v-if="!item.items && item.route"
                            :class="navLinkClasses(item)"
                            :to="item.route"
                        >
                            {{ $gettext(item.labelKey) }}
                        </RouterLink>

                        <span v-else-if="!item.items" :class="navLinkClasses(item)">
                            {{ $gettext(item.labelKey) }}
                        </span>

                        <template v-else>
                            <NavigationMenuTrigger
                                :class="[navLinkClasses(item), 'data-[state=open]:text-white!']"
                            >
                                {{ $gettext(item.labelKey) }}
                            </NavigationMenuTrigger>

                            <NavigationMenuContent>
                                <!-- The padding sits on the list, not on each row:
                                     a row keeps its own 2-unit block padding, and
                                     the panel gets the breathing room above the
                                     first one and below the last. -->
                                <ul
                                    class="m-0 shrink-0 list-none px-0 py-1"
                                    :class="panelClasses(item)"
                                >
                                    <li
                                        v-for="child in item.items"
                                        :key="child.labelKey"
                                        class="break-inside-avoid"
                                    >
                                        <NavigationMenuLink v-if="child.route" as-child>
                                            <RouterLink :to="child.route">
                                                {{ $gettext(child.labelKey) }}
                                            </RouterLink>
                                        </NavigationMenuLink>
                                        <NavigationMenuLink
                                            v-else
                                            :href="child.url"
                                            target="_blank"
                                            rel="noopener"
                                        >
                                            {{ $gettext(child.labelKey) }}
                                        </NavigationMenuLink>
                                    </li>
                                </ul>
                            </NavigationMenuContent>
                        </template>
                    </NavigationMenuItem>
                </NavigationMenuList>
            </NavigationMenu>

            <div class="ml-auto flex shrink-0 items-center gap-2">
                <a
                    class="header-icon hidden place-items-center min-[1280px]:grid"
                    :href="oldFrontendUrl"
                    :aria-label="$gettext('Old website')"
                    :title="$gettext('Old website')"
                >
                    <ArrowUpRight />
                </a>
                <Button
                    as="a"
                    variant="ghost"
                    class="h-auto border border-white bg-white px-4 py-2 text-meta! font-bold text-primary shadow-none hover:bg-white/85 hover:text-primary"
                    href="https://www.inter-actief.utwente.nl/oidc/authenticate/"
                >
                    {{ $gettext('Become a member') }}
                </Button>
                <UserButton />
                <LanguageSwitcher class="header-icon hidden min-[1280px]:grid" />
                <ThemeSwitcher class="header-icon hidden min-[1280px]:grid" />
                <button
                    type="button"
                    class="header-icon grid min-[1280px]:hidden"
                    :aria-label="$gettext('Open menu')"
                    @click="menuVisible = true"
                >
                    <Menu />
                </button>
            </div>
        </div>

        <!-- Phone: logo and hamburger, then the two actions -->
        <div class="flex flex-row items-center gap-3 px-6 pb-2 pt-3 md:hidden md:px-10">
            <Logo class="flex-1 [&_svg]:h-[3.2rem] [&_svg]:w-auto" />
            <button
                type="button"
                class="header-icon grid"
                :aria-label="$gettext('Open menu')"
                @click="menuVisible = true"
            >
                <Menu />
            </button>
        </div>

        <div class="flex flex-row gap-2 px-6 pb-3 md:hidden md:px-10">
            <Button
                as="a"
                variant="ghost"
                class="h-auto min-w-0 flex-1 border border-white bg-white px-4 py-2 text-meta! font-bold text-primary shadow-none hover:bg-white/85 hover:text-primary"
                href="https://www.inter-actief.utwente.nl/oidc/authenticate/"
            >
                {{ $gettext('Become a member') }}
            </Button>
            <div class="flex min-w-0 flex-1 [&_[data-slot=button]]:w-full">
                <UserButton />
            </div>
        </div>

        <MobileMenu v-model:visible="menuVisible" />
    </header>
</template>

<script setup lang="ts">
import Logo from '@/components/ui/Logo.vue'
import { Button } from '@/components/ui/shadcn/button'
import { useGettext } from 'vue3-gettext'
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUpRight, Menu } from '@lucide/vue'
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
} from '@/components/ui/shadcn/navigation-menu'
import UserButton from './UserButton.vue'
import MobileMenu from './MobileMenu.vue'
import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'
import ThemeSwitcher from '@/components/ui/ThemeSwitcher.vue'
import { mainMenu, type MenuItem } from '@/constants/pageCategories'

const { $gettext } = useGettext()
const mode = import.meta.env.VITE_ENV
const oldFrontendUrl = import.meta.env.VITE_OLD_FRONTEND_URL
const menuVisible = ref(false)
const route = useRoute()

const menu = mainMenu

/**
 * One column, or two once a section runs long: thirteen labels stacked would
 * make the panel taller than the screen it opens from.
 */
function panelClasses(item: MenuItem) {
    return (item.items?.length ?? 0) > 8 ? 'min-w-[44rem] columns-2' : 'min-w-[22rem]'
}

const path = computed(() => route.path.toLowerCase())

/** A section is active on its own page and on any of its children's pages. */
function isActive(item: MenuItem) {
    const targets = [item.route, ...(item.items ?? []).map((child) => child.route)]
        .filter((target): target is string => Boolean(target))
        .map((target) => target.toLowerCase().replace(/\/$/, ''))

    if (!targets.length) return false

    return targets.some((target) => {
        if (target === '') return path.value === '/'
        return path.value === target || path.value.startsWith(`${target}/`)
    })
}

/** One visual language for every top-level item, whether it is a link or a
 *  dropdown trigger. The underline is the same slide-in bar as `.link`.
 *
 *  The active look is NOT appended to the resting look: both set `font-weight`,
 *  `color` and the `::after` scale, and two utilities for one property resolve
 *  by the order they appear in the generated CSS, not by the order in the class
 *  attribute. The resting pair therefore wins and the active state never shows.
 *  Keep those three properties in the variants below and nowhere else. */
// No underline under the labels: the open panel sits directly on the bar, so
// the section it belongs to is the only thing that needs to read as active.
const navLinkShared =
    'relative flex h-full items-center gap-1 whitespace-nowrap px-[clamp(0.3rem,0.35vw,0.45rem)] text-meta transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current'

const navLinkResting = 'font-medium text-white/90'
const navLinkCurrent = 'font-bold text-white'

function navLinkClasses(item: MenuItem) {
    return [navLinkShared, isActive(item) ? navLinkCurrent : navLinkResting]
}
</script>
