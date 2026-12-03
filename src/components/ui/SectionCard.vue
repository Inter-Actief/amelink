<template>
    <!-- Use a single div for fall-through props like class -->
    <div>
        <Card
            class="gap-0 overflow-hidden rounded border-0 py-0 shadow-none"
            :class="[
                props.pageBg ? 'bg-background' : 'bg-page-highlight',
                props.maxHeight ? 'h-full' : '',
                props.flush ? 'gap-0' : '',
            ]"
        >
            <!-- The name being loaded sits on the navy bar, so the bar's own
                 skeleton step applies to it. -->
            <CardHeader
                v-if="props.name || props.loading"
                class="mb-0 flex w-full flex-row items-center gap-0 bg-primary p-0 text-primary-foreground [--skeleton:var(--skeleton-primary)]"
            >
                <div class="flex min-w-0 flex-1 items-center gap-3 px-3 py-2">
                    <component
                        :is="props.icon"
                        v-if="props.icon && !loading"
                        class="size-7 shrink-0 text-primary-foreground md:size-9"
                        :stroke-width="2.25"
                        aria-hidden="true"
                    />
                    <div
                        v-if="props.name && !loading"
                        class="my-auto min-w-0 text-section! font-extrabold text-primary-foreground"
                    >
                        {{ props.name }}
                    </div>
                    <!-- One bar height now: the section name is a fixed 2.25rem
                         line at 1.2 (2.7rem), not a viewport clamp. -->
                    <div v-if="props.loading" class="h-[2.7rem] w-[35%]">
                        <Skeleton class="h-full" />
                    </div>
                    <div class="ml-auto flex items-center text-meta text-primary-foreground">
                        <!-- Put e.g. a link here -->
                        <slot name="info" />
                    </div>
                </div>
            </CardHeader>
            <CardContent :class="props.flush ? 'p-0' : (props.pageBg ? 'px-0 py-4' : 'px-4 py-4')">
                <slot name="content" />
            </CardContent>
        </Card>
    </div>
</template>

<script lang="ts" setup>
import type { Component } from 'vue'
import { Card, CardContent, CardHeader } from '@/components/ui/shadcn/card'
import { Skeleton } from '@/components/ui/shadcn/skeleton'

interface Props {
    name?: string
    /** Lucide icon rendered in front of the section name, e.g. `Newspaper`. */
    icon?: Component
    pageBg?: boolean // if the background should be of the page or of a card
    maxHeight?: boolean // If the card should be max possible height
    loading?: boolean
    /** Drop the card padding so the content (e.g. a table and its toolbar) runs edge to edge. */
    flush?: boolean
}

const props = withDefaults(defineProps<Props>(), {
    pageBg: false,
    maxHeight: false,
    loading: false,
    flush: false,
})
</script>
