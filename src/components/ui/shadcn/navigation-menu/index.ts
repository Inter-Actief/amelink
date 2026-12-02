import { cva } from 'class-variance-authority'

export { default as NavigationMenu } from './NavigationMenu.vue'
export { default as NavigationMenuContent } from './NavigationMenuContent.vue'
export { default as NavigationMenuIndicator } from './NavigationMenuIndicator.vue'
export { default as NavigationMenuItem } from './NavigationMenuItem.vue'
export { default as NavigationMenuLink } from './NavigationMenuLink.vue'
export { default as NavigationMenuList } from './NavigationMenuList.vue'
export { default as NavigationMenuTrigger } from './NavigationMenuTrigger.vue'
export { default as NavigationMenuViewport } from './NavigationMenuViewport.vue'

/**
 * Structure only. The type, colour and hover rule of a top-level item belong to
 * the bar it sits in: a dropdown trigger has to look exactly like the plain
 * link next to it, so the header passes that language in and the primitive does
 * not compete with it.
 */
export const navigationMenuTriggerStyle = cva(
    'group inline-flex w-max cursor-pointer items-center bg-transparent outline-none disabled:pointer-events-none disabled:opacity-50',
)
