import { toast } from 'vue-sonner'

/**
 * Errors are raised from places that are not components (the Apollo error link,
 * the global error handler), so they cannot call a composable. The toaster is
 * mounted once in `App.vue`; `vue-sonner`'s `toast` is that same global handle.
 */
export function showError(message: string) {
    toast.error('Error', {
        description: message,
        duration: 5000,
    })
}
