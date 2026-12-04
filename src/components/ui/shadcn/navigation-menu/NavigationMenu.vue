<script setup lang="ts">
import type { NavigationMenuRootEmits, NavigationMenuRootProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { NavigationMenuRoot, useForwardPropsEmits } from 'reka-ui'
import { cn } from '@/lib/utils'
import NavigationMenuViewport from './NavigationMenuViewport.vue'

const props = withDefaults(
    defineProps<
        NavigationMenuRootProps & {
            class?: HTMLAttributes['class']
            viewport?: boolean
        }
    >(),
    {
        viewport: true,
    },
)
const emits = defineEmits<NavigationMenuRootEmits>()

const delegatedProps = reactiveOmit(props, 'class', 'viewport')
const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
    <!-- `nav` is reka's own default element, so the accessible name lands on the
         landmark and the header keeps no wrapper of its own. -->
    <NavigationMenuRoot
        v-slot="slotProps"
        data-slot="navigation-menu"
        :data-viewport="viewport"
        v-bind="forwarded"
        :class="
            cn('group/navigation-menu relative flex max-w-max flex-1 items-center', props.class)
        "
    >
        <slot v-bind="slotProps" />
        <NavigationMenuViewport v-if="viewport" />
    </NavigationMenuRoot>
</template>
