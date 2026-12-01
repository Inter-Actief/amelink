<script setup lang="ts">
import Content from '@/components/ui/Content.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import { computed, ref, watch } from 'vue'
import { useGettext } from 'vue3-gettext'
import { useQuery } from '@/composables/queries'
import { markedText } from '@/functions/functions'
import { imageSrc } from '@/composables/util'
import { ArrowLeft, ArrowUpRight } from '@lucide/vue'
import { Button } from '@/components/ui/shadcn/button'
import { Spinner } from '@/components/ui/shadcn/spinner'

const { $gettext } = useGettext()
const props = defineProps({
    slug: String,
})

const query = useQuery('company', { slug: props.slug! })
const { result, loading } = query
const body = ref('')
watch(
    result,
    async (newResult) => {
        if (!newResult) return
        body.value = await markedText(newResult.company?.profile ?? '')
    },
    { immediate: true },
)
</script>

<template>
    <Content>
        <Spinner v-if="loading" class="size-[5rem] text-primary" :label="$gettext('Loading')" />
        <div v-if="!loading && !result">
            <h2>{{ $gettext('We could not find this company.') }}</h2>
            <RouterLink :to="{ name: 'companies' }" class="link flex flex-row">
                <ArrowLeft />
                {{ $gettext('View all companies') }}
            </RouterLink>
        </div>
        <div v-else class="grid grid-cols-1 lg:grid-cols-8 gap-5">
            <div class="order-2 lg:order-0 lg:col-span-5">
                <SectionCard :name="$gettext('Company profile')">
                    <template #info> </template>
                    <template #content>
                        <div v-html="body" class="text"></div>
                    </template>
                </SectionCard>
            </div>
            <div class="order-1 lg:order-0 lg:col-span-3">
                <SectionCard :name="result?.company?.name!">
                    <template #content>
                        <img
                            v-image-error
                            :src="imageSrc(result?.company?.logo)"
                            :alt="result?.company?.name ?? ''"
                            class="mx-auto max-h-40 rounded p-5"
                        />
                        <p class="py-5 text font-semibold">
                            {{ result?.company?.shortDescription ?? '' }}
                        </p>
                        <!-- The fill, the 3.75rem height and the 2.5rem arrow are the
                             button this replaced: the company card's one link out.
                             The colour is spelled out because `cn` treats the
                             variant's `text-primary-foreground` and a call-site
                             `text-body` as the same group and keeps the last one. -->
                        <Button
                            as="a"
                            :href="result?.company?.url"
                            target="_blank"
                            rel="noopener"
                            class="h-[3.75rem] gap-[0.5rem] px-[1rem] text-primary-foreground"
                        >
                            {{ $gettext('Website') }}
                            <ArrowUpRight class="size-[2.5rem]" aria-hidden="true" />
                        </Button>
                    </template>
                </SectionCard>
            </div>
        </div>
    </Content>
</template>
