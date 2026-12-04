<script setup lang="ts">
import type { ProgressRootProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from '@/lib/utils'
import { ProgressIndicator, ProgressRoot } from 'reka-ui'

const props = withDefaults(defineProps<ProgressRootProps & { class?: HTMLAttributes['class'] }>(), {
    modelValue: 0,
})

const delegatedProps = reactiveOmit(props, 'class')
</script>

<template>
    <ProgressRoot
        data-slot="progress"
        v-bind="delegatedProps"
        :class="cn('bg-primary/20 relative h-2 w-full overflow-hidden rounded-full', props.class)"
    >
        <ProgressIndicator
            data-slot="progress-indicator"
            class="bg-primary h-full w-full flex-1 transition-all data-[state=indeterminate]:w-1/3 data-[state=indeterminate]:animate-[progressSweep_1.4s_ease-in-out_infinite]"
            :style="
                props.modelValue === null
                    ? undefined
                    : `transform: translateX(-${100 - (props.modelValue ?? 0)}%);`
            "
        />
    </ProgressRoot>
</template>
