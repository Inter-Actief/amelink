<template>
    <component :is="wrapperElement" v-bind="wrapperProps" class="group @container block h-full">
        <Card
            class="relative h-full gap-0 overflow-hidden rounded border border-page-tile-border bg-page-tile py-0 text-foreground shadow-none transition-colors group-hover:border-foreground dark:[--muted-foreground:var(--surface-200)] [--skeleton:var(--skeleton-tile)]"
            :style="typeVars"
        >
            <CardContent
                class="flex h-full flex-1 flex-col p-0"
                :class="!isLogo ? compactContentClasses : ''"
            >
                <!-- Pinned is an icon in the corner: the word adds nothing and the
                     pin already says it. It stays out of the text flow. -->
                <span
                    v-if="props.pinned && !props.loading"
                    class="absolute right-[0.7rem] top-[0.65rem] z-[1] text-primary dark:text-primary-300"
                    role="img"
                    :aria-label="$gettext('Pinned')"
                    :title="$gettext('Pinned')"
                >
                    <Pin :size="16" :stroke-width="2.5" />
                </span>

                <div
                    v-if="hasMedia"
                    class="relative overflow-hidden rounded-t-[calc(var(--border-radius)-1px)]"
                    :class="!isLogo ? compactMediaClasses : ''"
                >
                    <!-- The plate colour is a theme step (`page.logoPlate`), not a
                         literal: white on light, grey on dark. -->
                    <div
                        v-if="isLogo"
                        class="flex h-[7.2rem] items-center justify-center bg-page-logo-plate p-5"
                    >
                        <Skeleton v-if="props.loading" class="h-full w-full" />
                        <img
                            v-else-if="props.image"
                            v-image-error="props.placeholder"
                            :src="props.image"
                            :alt="props.title ?? ''"
                            class="max-h-full max-w-full object-contain"
                        />
                        <div v-else class="h-full w-full" />
                    </div>

                    <div
                        v-else-if="props.loading"
                        class="bg-page-highlight"
                        :class="[mediaBoxClass, compactSkeletonClasses]"
                    >
                        <Skeleton class="h-full" />
                    </div>

                    <AppImage
                        v-else
                        :src="props.image || props.placeholder"
                        :alt="props.title ?? ''"
                        :aspect="imageAspect"
                        :fit="props.image ? props.fit : 'cover'"
                        :placeholder="props.placeholder"
                        :class="compactImageClasses"
                    />
                </div>

                <div
                    class="flex flex-col gap-1.5 px-4 py-4"
                    :class="!isLogo ? compactBodyClasses : ''"
                >
                    <!-- The loading state enumerates the same rows, in the same order
                         and at the same heights, as the loaded card below. Bar heights
                         are the rendered line boxes, not the font sizes: a 1.4rem date
                         sits in a ~1.9rem line box, an excerpt line in ~1.9rem.

                         An activity tile (hasFacts) has no row up here at all, so it
                         reserves none: its skeleton starts at the title. -->
                    <div
                        v-if="props.loading && !isLogo && !hasFacts"
                        class="flex flex-row items-center justify-between gap-2"
                    >
                        <Skeleton class="h-[2.1rem] w-[10rem]" />
                        <Skeleton v-if="props.label" class="h-[2.1rem] w-[5rem]" />
                    </div>

                    <span
                        v-if="!props.loading && props.kicker && !labelText"
                        class="text-meta font-medium text-muted-foreground"
                        >{{ props.kicker }}</span
                    >

                    <!--
                        An activity card leads with its title and answers "when and
                        where" on one quiet line underneath: no field labels, no end
                        time, start time only. The type rides that line instead of
                        getting a row of its own.
                    -->
                    <template v-if="hasFacts">
                        <!-- The bars are the rendered line boxes of the real rows, not
                             their font sizes: a title line is ~2.4rem tall, the facts
                             line 1.9rem, a teaser line 1.95rem. Anything smaller and the
                             tile grows the moment the data lands. -->
                        <div v-if="props.loading" class="w-full">
                            <Skeleton class="h-[2.4rem] w-[90%]" />
                            <Skeleton class="h-[2.4rem] w-[55%]" />
                        </div>
                        <!-- The clamp lives on the outer span; the sliding rule sits
                             on the inline text inside it, so it stops at the words on
                             every line instead of spanning the text column. -->
                        <span
                            v-else-if="props.title"
                            class="line-clamp-2 min-w-0 text-card-title font-bold leading-tight"
                            ><span class="tile-title">{{ props.title }}</span></span
                        >

                        <div v-if="props.loading" class="w-full">
                            <Skeleton class="h-[1.9rem] w-[70%]" />
                        </div>
                        <div
                            v-else
                            class="flex flex-row items-center gap-1.5 overflow-hidden text-meta leading-[1.35] text-muted-foreground"
                        >
                            <span class="min-w-0 truncate tabular-nums">{{ props.facts }}</span>
                            <template v-if="labelText">
                                <span aria-hidden="true" class="shrink-0 opacity-60">·</span>
                                <span class="type-label shrink-0 font-semibold" :style="typeVars">{{
                                    labelText
                                }}</span>
                            </template>
                        </div>

                        <div v-if="props.loading" class="w-full">
                            <Skeleton class="h-[1.95rem] w-full" />
                            <Skeleton class="h-[1.95rem] w-[80%]" />
                        </div>
                        <div
                            v-else-if="props.subtitle || $slots.default"
                            class="m-0 text-meta leading-[1.4] text-muted-foreground [&_li]:m-0 [&_li]:inline [&_p+p]:before:content-['_'] [&_p]:m-0 [&_p]:inline"
                        >
                            <slot>{{ props.subtitle }}</slot>
                        </div>
                    </template>

                    <template v-else>
                        <!-- Date on the left, activity type on the right. The type is a
                             plain coloured word: the colour is carried by the glow the
                             card gets while it is hovered, not by a badge. -->
                        <div
                            v-if="!props.loading && (props.date || labelText)"
                            class="flex flex-row items-center justify-between gap-2"
                        >
                            <span
                                v-if="props.date"
                                class="text-meta font-medium text-muted-foreground tabular-nums"
                            >
                                {{ dateParts.day }} {{ dateParts.monthYear }}
                            </span>
                            <span
                                v-if="labelText"
                                class="type-label text-meta font-semibold leading-[1.5]"
                                :style="typeVars"
                                >{{ labelText }}</span
                            >
                        </div>

                        <div class="flex flex-row items-start justify-between gap-2">
                            <div v-if="props.loading" class="flex w-full flex-col gap-1">
                                <!-- A company name is one line; an article title wraps
                                     to two, which is what the grid sizes on. -->
                                <Skeleton class="h-[2.3rem] w-[90%]" />
                                <!-- In the row layout the title sits beside the picture
                                     and mostly fits one line (68% of a real
                                     publication page), so the second line is only
                                     reserved in the column layout. -->
                                <Skeleton
                                    v-if="!isLogo"
                                    class="h-[2.3rem] w-[55%]"
                                    :class="
                                        props.skeletonTitleLines > 1 ? '' : '@min-[320px]:hidden'
                                    "
                                />
                            </div>
                            <span
                                v-else-if="props.title"
                                class="line-clamp-2 min-w-0 text-card-title font-bold leading-tight"
                                ><span class="tile-title">{{ props.title }}</span></span
                            >
                        </div>

                        <div v-if="props.loading && props.skeletonLines > 0" class="flex flex-col">
                            <Skeleton
                                v-for="line in props.skeletonLines"
                                :key="line"
                                class="h-[2rem]"
                                :class="line === props.skeletonLines ? 'w-[62%]' : 'w-full'"
                            />
                        </div>
                        <div
                            v-else-if="props.subtitle || $slots.default"
                            class="m-0 text-meta leading-[1.4] text-muted-foreground [&_li]:m-0 [&_li]:inline [&_p+p]:before:content-['_'] [&_p]:m-0 [&_p]:inline"
                        >
                            <slot>{{ props.subtitle }}</slot>
                        </div>
                    </template>

                    <!-- Reserve the footer row while loading: the loaded card keeps
                         it at the bottom (mt-auto), so dropping it would shrink the
                         tile by a line and shift the grid when the data lands. -->
                    <span
                        v-if="props.loading && !props.hideAction"
                        class="link mt-auto inline-flex items-center gap-1.5 pt-2"
                    >
                        <Skeleton class="h-[2.3rem] w-[6rem]" />
                    </span>

                    <!-- a plain .link: the sliding underline is the site-wide one -->
                    <span
                        v-else-if="showFooter"
                        class="link mt-auto inline-flex items-center gap-1.5 pt-2 text-meta font-semibold text-primary dark:text-primary-300"
                    >
                        {{ props.actionLabel || $gettext('Read more')
                        }}<ArrowRight class="size-[1.3rem]" />
                    </span>
                </div>
            </CardContent>
        </Card>
    </component>
</template>

<script setup lang="ts">
import { Card, CardContent } from '@/components/ui/shadcn/card'
import { Skeleton } from '@/components/ui/shadcn/skeleton'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { computed } from 'vue'
import { useGettext } from 'vue3-gettext'
import { ArrowRight, Pin } from '@lucide/vue'
import AppImage, { type ImageAspect } from './AppImage.vue'
import { formattedDateBlock } from '@/functions/functions.ts'

const { $gettext } = useGettext()

type Aspect = 'a4' | '4/3' | 'video' | 'square' | 'logo'

interface Props {
    /** Image URL, already resolved through imageSrc(). */
    image?: string | null
    /** Shown instead of the image when it fails to load. */
    placeholder?: string
    /** Fixed media ratio, so tiles line up regardless of the upload. `logo`
     *  renders a contained logo well instead of a photo box. */
    aspect?: Aspect
    /** How the image fills its box. Logos are contained, photos are covered. */
    fit?: 'cover' | 'contain'
    title?: string
    /** Small label above the title, e.g. the section an item belongs to. */
    kicker?: string
    /** Coloured label instead of `kicker` (activity type, with its own colour). */
    label?: { text: string; color: string }
    subtitle?: string
    /** Show the media box even without an image (it then shows the placeholder),
     *  for lists where some items have a picture and the grid must line up. */
    showMedia?: boolean
    /** Date shown in the blue block, on the media or next to the title. */
    date?: number | string
    /** A single facts line under the title (when and where). When set, the title
     *  leads the card and `date`/`label` collapse into this line instead. */
    facts?: string
    /** Renders the pinned badge next to the title. */
    pinned?: boolean
    to?: RouteLocationRaw
    href?: string
    /** Label of the footer affordance; defaults to "Read more". */
    actionLabel?: string
    /** Hide the footer affordance while keeping the card linkable. */
    hideAction?: boolean
    /** Render Skeletons with the same geometry as the real tile. */
    loading?: boolean
    /** Text lines the loaded tile shows (an excerpt or a subtitle), so the
     *  skeleton reserves the same space. Grids whose cards have no second text
     *  block leave this at 0. */
    skeletonLines?: number
    /** Title lines in the compact row layout, where the title sits beside the
     *  picture. Most titles take two; a grid of short titles (publication
     *  covers) takes one. The column layout always reserves two. */
    skeletonTitleLines?: number
}

const props = withDefaults(defineProps<Props>(), {
    aspect: '4/3',
    fit: 'cover',
    placeholder: '/images/placeholder/photo.jpg',
    skeletonLines: 0,
    skeletonTitleLines: 2,
})

/**
 * Static map: Tailwind only emits classes it can find as literals, so a
 * composed class such as `aspect-${props.aspect}` would silently not exist.
 * `logo` is not a ratio, it gets its own well.
 */
const ASPECT_CLASS: Record<Aspect, string> = {
    a4: 'aspect-a4',
    '4/3': 'aspect-4/3',
    video: 'aspect-video',
    square: 'aspect-square',
    logo: '',
}

/**
 * `loading` used to imply a media box, which invented a picture on text-only
 * cards and made them a third taller than the card they stood in for. A
 * skeleton only shows media when the loaded tile would: it has an image, it is
 * a logo well, or the caller opted in with `showMedia`.
 */
const isLogo = computed(() => props.aspect === 'logo')
const hasMedia = computed(() => Boolean(props.image || isLogo.value || props.showMedia))
const mediaBoxClass = computed(() => ASPECT_CLASS[props.aspect])

/**
 * Above 320px of card width the card becomes a row. These variants are always
 * prefixed so they only apply inside that container query.
 */
const compactContentClasses =
    '@min-[320px]:flex @min-[320px]:flex-row-reverse @min-[320px]:items-stretch'
const compactMediaClasses =
    '@min-[320px]:min-h-0 @min-[320px]:w-1/3 @min-[320px]:max-w-1/3 @min-[320px]:flex-none @min-[320px]:self-stretch @min-[320px]:rounded-tl-none @min-[320px]:rounded-tr-[calc(var(--border-radius)-1px)] @min-[320px]:rounded-br-[calc(var(--border-radius)-1px)] @min-[320px]:rounded-bl-none'
const compactBodyClasses = '@min-[320px]:min-w-0 @min-[320px]:flex-1 @min-[320px]:self-stretch'
const compactImageClasses =
    '@min-[320px]:absolute @min-[320px]:inset-0 @min-[320px]:h-full @min-[320px]:w-full @min-[320px]:aspect-auto! @min-[320px]:object-cover!'
const compactSkeletonClasses =
    '@min-[320px]:absolute @min-[320px]:inset-0 @min-[320px]:h-full @min-[320px]:aspect-auto!'

/** TileCard's own aspect names mapped onto the ones AppImage knows. */
const imageAspect = computed<ImageAspect>(() => {
    switch (props.aspect) {
        case 'a4':
            return 'a4'
        case 'video':
            return '16/9'
        case 'square':
            return 'square'
        default:
            return '4/3'
    }
})
/** An empty string still selects this layout, which the loading tiles rely on. */
const hasFacts = computed(() => props.facts !== undefined)
const dateParts = computed(() => formattedDateBlock(props.date ?? 0))
const labelText = computed(() => props.label?.text ?? '')
/// The card's accent: the label colour, used by the type word.
const typeVars = computed(() => (props.label ? { '--type': `#${props.label.color}` } : undefined))

/**
 * The whole tile is the link, so the "Read more" footer is an affordance only
 * and must never introduce a nested anchor or button.
 */
const hasLink = computed(() => Boolean(props.to || props.href))

/**
 * The type colour may not turn a grid of cards into a colour chart: it stays a
 * plain word on the facts line and never touches the frame.
 */
const showFooter = computed(() => hasLink.value && !props.hideAction && !props.loading)
const wrapperElement = computed(() => {
    if (props.to) {
        return RouterLink
    }

    return props.href ? 'a' : 'div'
})
const wrapperProps = computed(() => {
    const classes = 'block no-underline text-inherit h-full'

    if (props.to) {
        return { to: props.to, class: classes }
    }

    if (props.href) {
        return { href: props.href, class: classes }
    }

    return { class: classes }
})
</script>

<style scoped>
/*
 * The type word keeps its hue but is mixed towards the theme's own text colour:
 * because --foreground flips, one declaration darkens the word on a light card
 * and lightens it on a dark one. A `:global(.dark)` rule cannot be used for this —
 * it is silently dropped inside a scoped block — and the raw type colour measures
 * 1.06:1 on a dark card for a dark label such as #372652.
 */
.type-label {
    color: color-mix(in srgb, var(--type) 45%, var(--foreground));
}

/*
 * Hover, and nothing else: the frame goes to the theme's ink colour (the same
 * declaration darkens the frame on a light card and flips it to white on a dark
 * one) and a 2px rule grows under the title from the left. No shadow, no lift,
 * no colour — a coloured glow is decoration that repeats the type word.
 *
 * The rule follows the words, not the text column. It cannot be an absolutely
 * positioned bar on the title: the title is a flex item clamped with
 * `-webkit-line-clamp`, so an `inline-block` would lose the clamp and a block
 * would draw the bar across the whole column. Instead it is painted as a
 * per-line background on the inline text inside the clamped box —
 * `box-decoration-break: clone` gives every line fragment its own bar, each
 * exactly as wide as that line, and `background-size` slides it in.
 */
.tile-title {
    /* The base reset in main.css sets `font-weight: normal` on *every*
     * element, so a weight utility on the clamped box above does not reach the
     * text inside it — this span would render regular. Inherit the box's
     * weight explicitly. */
    font-weight: inherit;
    padding-bottom: 0.15rem;
    background-image: linear-gradient(currentColor, currentColor);
    background-repeat: no-repeat;
    background-position: 0 100%;
    background-size: 0 0.2rem;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    transition: background-size 300ms ease;
}

.group:hover .tile-title {
    background-size: 100% 0.2rem;
}
</style>
