<template>
    <div class="w-full py-5" :class="props.light ? 'bg-[var(--p-page-highlight)]' : ''">
        <!-- The page gutter: px-6 (1.5rem) on phones, px-10 (2.5rem) from md.
             Both are whole steps of the 0.25rem spacing scale. -->
        <div class="mx-auto w-full max-w-[var(--content-max-width)] px-6 md:px-10">
            <slot />
        </div>
    </div>
</template>

<script setup lang="ts">
interface Props {
    light?: boolean
}

const props = withDefaults(defineProps<Props>(), {
    light: false,
})
</script>
