<template>
    <Button
        v-if="!oidc.isAuthenticated"
        type="button"
        variant="ghost"
        class="h-auto border border-white/45 bg-transparent px-4 py-2 text-meta! font-medium text-inherit shadow-none hover:border-white/70 hover:bg-white/15 hover:text-inherit"
        @click="oidc.login"
    >
        {{ $gettext('Sign-in') }}
    </Button>
    <DropdownMenu v-else>
        <DropdownMenuTrigger as-child>
            <Button
                variant="ghost"
                class="h-auto border border-white/45 bg-transparent px-4 py-2 font-medium text-inherit shadow-none hover:border-white/70 hover:bg-white/15 hover:text-inherit"
                :aria-label="$gettext('Account')"
            >
                <UserIcon />
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="min-w-[18rem]">
            <DropdownMenuLabel class="truncate">{{ oidc.profile?.name }}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem class="cursor-pointer" @select="oidc.logout()">
                {{ $gettext('Logout') }}
            </DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
</template>

<script lang="ts" setup>
import { useOidcStore } from '@/stores/oidcStore'
import { UserIcon } from '@lucide/vue'
import { useGettext } from 'vue3-gettext'
import { Button } from '@/components/ui/shadcn/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/shadcn/dropdown-menu'

const { $gettext } = useGettext()
const oidc = useOidcStore()
</script>
