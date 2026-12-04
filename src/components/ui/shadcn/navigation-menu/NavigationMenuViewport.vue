<script setup lang="ts">
import type { NavigationMenuViewportProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { NavigationMenuViewport, useForwardProps } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps<NavigationMenuViewportProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
    <!-- The panel is the bar's continuation: glued to its bottom edge (`top-
         full`, no gap), square at the top, rounded only where it hangs free,
         and separated from the navy bar by the same 2px brand line the section
         bars use. -->
    <div class="absolute left-0 top-full isolate z-[60] w-full">
        <NavigationMenuViewport
            data-slot="navigation-menu-viewport"
            v-bind="forwardedProps"
            :class="
                cn(
                    'relative left-(--reka-navigation-menu-viewport-left) h-(--reka-navigation-menu-viewport-height) w-full origin-top overflow-hidden rounded-b border-t-2 border-primary bg-popover text-popover-foreground shadow-xl data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 md:w-(--reka-navigation-menu-viewport-width)',
                    props.class,
                )
            "
        />
    </div>
</template>
