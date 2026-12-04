<script setup lang="ts">
import Content from '@/components/ui/Content.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import { computed, ref, watch } from 'vue'
import { useGettext } from 'vue3-gettext'
const { $gettext } = useGettext()
import { publicationUrl } from '@/functions/functions.ts'
import Pagination from '@/components/ui/Pagination.vue'
import { usePagedQuery } from '@/composables/queries'
import TileCard from '@/components/ui/TileCard.vue'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/shadcn/select'

/** A Select item needs a value, so "no filter" is a value of its own. */
const ALL_TYPES = '__all__'

const type = ref<string | undefined>(undefined)
const { rows, loading, startOver, result } = usePagedQuery('publicationOverview', {
    rows: 50,
    variables: { type: type.value },
})
const queryItems = computed(() => result.value?.publications?.results)
const types = computed(() => result.value?.publicationTypes?.map((p) => p?.typeName) ?? [])

// A filter asks a different question, so the list starts over with it.
watch(type, (value) => startOver({ type: value }))

/** The Select hands over its own "no filter" value, which is not a type. */
function selectType(value: unknown) {
    const selected = String(value ?? ALL_TYPES)
    type.value = selected === ALL_TYPES ? undefined : selected
}
</script>

<template>
    <Content>
        <SectionCard :name="$gettext('Publications')">
            <template #info>
                <Select :model-value="type ?? ALL_TYPES" @update:model-value="selectType">
                    <SelectTrigger
                        class="h-[3.6rem] w-[9.2rem] border-input bg-field text-meta text-foreground"
                        :aria-label="$gettext('Filter publications')"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem :value="ALL_TYPES">{{ $gettext('All types') }}</SelectItem>
                        <SelectItem v-for="name in types" :key="name" :value="name!">
                            {{ name }}
                        </SelectItem>
                    </SelectContent>
                </Select>
            </template>
            <template #content>
                <div
                    class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 pb-4"
                >
                    <template v-if="loading">
                        <TileCard
                            v-for="_ in rows"
                            :key="`skeleton-${_}`"
                            loading
                            aspect="a4"
                            show-media
                            :skeleton-title-lines="1"
                        />
                    </template>
                    <template v-else>
                        <TileCard
                            v-for="item in queryItems"
                            :key="item?.id"
                            :image="item?.thumbnail"
                            :title="item?.name ?? ''"
                            :date="item?.datePublished"
                            aspect="a4"
                            placeholder="/images/placeholder/book.svg"
                            :href="publicationUrl(item?.file!)"
                        />
                    </template>
                </div>
                <p v-if="!loading && !queryItems?.length" class="m-0 pb-4">
                    {{ $gettext('There are no publications yet.') }}
                </p>
                <Pagination />
            </template>
        </SectionCard>
    </Content>
</template>
