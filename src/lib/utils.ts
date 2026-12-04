import { extendTailwindMerge } from 'tailwind-merge'

/**
 * `cn` with our own type scale taught to the merge.
 *
 * tailwind-merge decides which utility wins by parsing class names, and its
 * default model treats every `text-*` as one group: given `text-body` and
 * `text-primary-foreground` it keeps only the last one, so a component that
 * states a size silently loses its colour (or the other way round) — a navy
 * button with `text-foreground` on it, for example. Declaring the five semantic
 * sizes of `@theme` as the font-size group is what lets
 * `class="text-meta text-foreground"` mean both.
 */
export const cn = extendTailwindMerge({
    extend: {
        classGroups: {
            'font-size': [{ text: ['page-title', 'section', 'card-title', 'body', 'meta'] }],
        },
    },
})
