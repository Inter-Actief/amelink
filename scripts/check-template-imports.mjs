#!/usr/bin/env node
// Every component tag in a <template> must be imported in that file's <script>.
// A missing import does not fail the build or vue-tsc: Vue renders the tag as a
// plain HTML element, so `<Button>` silently becomes an unstyled <button>, and a
// `<SectionCard>` wrapping a whole list disappears without a console error.
//   node scripts/check-template-imports.mjs
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Registered globally by the router or by Vue itself, so no import is expected.
// SwiperSlide is registered as the `swiper-slide` element by swiper's own setup.
const builtins = new Set([
    'RouterLink',
    'RouterView',
    'Transition',
    'TransitionGroup',
    'Suspense',
    'KeepAlive',
    'Teleport',
    'SwiperSlide',
    'component',
    'slot',
    'template',
    'Fragment',
])

/** `section-card` is `SectionCard`: Vue accepts either spelling, so must we. */
const toPascalCase = (tag) => tag.replace(/(^|-)([a-z0-9])/g, (_, __, letter) => letter.toUpperCase())

const files = []
const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name)
        if (entry.isDirectory()) walk(path)
        else if (entry.name.endsWith('.vue')) files.push(path)
    }
}
walk('src')

let failed = 0

for (const file of files) {
    const source = readFileSync(file, 'utf8')
    const template = source.slice(source.indexOf('<template>'), source.lastIndexOf('</template>'))
    // Only the script blocks: taking everything after "<script" would include the
    // template itself in script-first files and hide every missing import.
    const script = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
        .map((match) => match[1])
        .join('\n')

    // PascalCase tags and hyphenated custom elements; `section-card` would slip
    // through a `[A-Z]`-only scan, and that is the spelling a newcomer reaches for.
    const tags = new Set([
        ...[...template.matchAll(/<([A-Z][A-Za-z0-9]*)/g)].map((match) => match[1]),
        ...[...template.matchAll(/<([a-z][a-z0-9]*(?:-[a-z0-9]+)+)/g)].map((match) =>
            toPascalCase(match[1]),
        ),
    ])

    for (const tag of tags) {
        if (builtins.has(tag)) continue
        if (new RegExp(`(^|[^A-Za-z0-9_])${tag}([^A-Za-z0-9_]|$)`).test(script)) continue
        console.log(`${file} -> <${tag}> is not imported`)
        failed++
    }
}

if (failed === 0) console.log(`every template tag in ${files.length} files is imported`)
process.exit(failed === 0 ? 0 : 1)
