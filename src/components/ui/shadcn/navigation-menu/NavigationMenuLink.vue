<script setup lang="ts">
import type { NavigationMenuLinkEmits, NavigationMenuLinkProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { NavigationMenuLink, useForwardPropsEmits } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps<NavigationMenuLinkProps & { class?: HTMLAttributes['class'] }>()
const emits = defineEmits<NavigationMenuLinkEmits>()

const delegatedProps = reactiveOmit(props, 'class')

const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
    <!-- One row of a panel: the same padding and hover wash the header's own
         dropdown used, at `text-meta` rather than Tailwind's `text-sm`, which
         lands at 8px on the 60% root. The hover colour is the brand navy at 7%,
         not `--accent`: the panel is a light surface inside a navy bar. -->
    <NavigationMenuLink
        data-slot="navigation-menu-link"
        v-bind="forwarded"
        :class="
            cn(
                'block break-inside-avoid px-5 py-2 text-meta text-inherit no-underline outline-none transition-colors duration-150 hover:bg-primary/[0.07] hover:text-primary focus-visible:bg-primary/[0.07] focus-visible:text-primary data-[active]:text-primary',
                props.class,
            )
        "
    >
        <slot />
    </NavigationMenuLink>
</template>
