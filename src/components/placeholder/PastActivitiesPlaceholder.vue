<template>
    <Table>
        <TableHeader>
            <TableRow class="border-0 bg-primary hover:bg-primary">
                <TableHead class="w-[15%] px-4 py-2 text-meta font-bold text-primary-foreground">
                    {{ $gettext('Date') }}
                </TableHead>
                <TableHead class="px-4 py-2 text-meta font-bold text-primary-foreground">
                    {{ $gettext('Activity') }}
                </TableHead>
                <TableHead class="w-[10%] px-4 py-2 text-primary-foreground">
                    <Camera aria-hidden="true" />
                    <span class="sr-only">{{ $gettext('Photos') }}</span>
                </TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            <!-- A real row is one line box plus cell padding (~48px) on a wide
                 screen and two on a phone (~65px); the wrapper reserves that, the
                 bar only stands in for the text. -->
            <TableRow
                v-for="row in skeletonItems"
                :key="row"
                class="border-0 odd:bg-page-highlight hover:bg-page-row-hover"
            >
                <TableCell class="px-4 py-2 whitespace-normal">
                    <div class="flex h-[4.8rem] items-center md:h-[3.96rem]">
                        <Skeleton class="h-[2.3rem] w-full" />
                    </div>
                </TableCell>
                <TableCell class="px-4 py-2 whitespace-normal">
                    <div class="flex h-[4.8rem] items-center md:h-[3.96rem]">
                        <Skeleton class="h-[2.3rem] w-full" />
                    </div>
                </TableCell>
                <TableCell class="px-4 py-2 whitespace-normal">
                    <div class="flex h-[4.8rem] items-center md:h-[3.96rem]">
                        <Skeleton class="h-[2.3rem] w-[4rem]" />
                    </div>
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>

    <!-- The paginator stands in at the same height while the rows load, so the
         block does not grow a bar when the first page arrives. -->
    <div class="flex h-[4.5rem] items-center justify-center gap-2" aria-hidden="true">
        <Skeleton v-for="n in 5" :key="n" class="size-[2.5rem]" />
        <Skeleton class="h-[2.5rem] w-[6rem]" />
    </div>
</template>

<script lang="ts" setup>
import { Camera } from '@lucide/vue'
import { useGettext } from 'vue3-gettext'
import { Skeleton } from '@/components/ui/shadcn/skeleton'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/shadcn/table'

const { $gettext } = useGettext()

const skeletonItems = Array.from({ length: 20 }, (_, index) => index)
</script>
