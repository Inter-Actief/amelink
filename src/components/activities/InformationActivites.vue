<template>
    <SectionCard :name="$gettext('Who, what, where, when...')">
        <template #content>
            <div class="space-y-3 pt-4">
                <div class="grid grid-cols-12 gap-4">
                    <div class="col-span-3 font-bold">{{ $gettext('Who') }}</div>
                    <div class="col-span-9">
                        <Skeleton v-if="loading" class="h-[2.2rem] w-[40%]" />
                        <span v-else>{{ props.item.organizer.name }}</span>
                    </div>
                </div>
                <div class="grid grid-cols-12 gap-4">
                    <div class="col-span-3 font-bold">{{ $gettext('What') }}</div>
                    <div class="col-span-9">
                        <Skeleton v-if="loading" class="h-[2.2rem] w-[60%]" />
                        <span v-else>{{ props.item.summary }}</span>
                    </div>
                </div>
                <div class="grid grid-cols-12 gap-4">
                    <div class="col-span-3 font-bold">{{ $gettext('Where') }}</div>
                    <div class="col-span-9">
                        <Skeleton v-if="loading" class="h-[2.2rem] w-[50%]" />
                        <span v-else>{{ props.item.location }}</span>
                    </div>
                </div>
                <div class="grid grid-cols-12 gap-4">
                    <div class="col-span-3 font-bold">{{ $gettext('When') }}</div>
                    <div class="col-span-9">
                        <template v-if="loading">
                            <div class="space-y-2">
                                <Skeleton class="h-[2.2rem] w-[70%]" />
                                <Skeleton class="h-[2.2rem] w-[75%]" />
                            </div>
                        </template>
                        <span v-else>
                            <template v-if="props.item.entireDay ?? false">
                                {{ formattedData(props.item.begin) }}
                            </template>
                            <template v-else>
                                {{ formattedData(props.item.begin) }} {{ $gettext('from') }}
                                {{ formattedTime(props.item.begin) }} {{ $gettext('until') }}
                                {{ formattedTime(props.item.end) }}
                            </template>
                        </span>
                    </div>
                </div>
                <div class="grid grid-cols-12 gap-4">
                    <div class="col-span-3 font-bold">{{ $gettext('Label') }}</div>
                    <div class="col-span-9">
                        <Skeleton v-if="loading" class="h-[2.2rem] w-[35%]" />
                        <span v-else>{{ props.item.activityLabel[`nameEn`] }}</span>
                    </div>
                </div>
                <div class="grid grid-cols-12 gap-4">
                    <div class="col-span-3 font-bold">{{ $gettext('Costs') }}</div>
                    <div class="col-span-9">
                        <Skeleton v-if="loading" class="h-[2.2rem] w-[25%]" />
                        <template v-else>
                            <template v-if="props.item.hasCosts">
                                {{ props.item.price }} euro
                            </template>
                            <template v-else>
                                {{ $gettext('Free') }}
                            </template>
                        </template>
                    </div>
                </div>
            </div>
        </template>
    </SectionCard>
</template>

<script setup lang="ts">
import { formattedData, formattedTime } from '@/functions/functions'
import { useGettext } from 'vue3-gettext'
import SectionCard from '../ui/SectionCard.vue'
import { Skeleton } from '@/components/ui/shadcn/skeleton'
import type { SingleActivitiesQuery } from '@/gql/graphql'

type Activity = NonNullable<SingleActivitiesQuery['activity']>

interface Props {
    item: Activity
    loading?: boolean
}

const gettext = useGettext()

const { $gettext } = gettext
const props = withDefaults(defineProps<Props>(), {
    loading: false,
})
</script>
