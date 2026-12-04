<template>
    <div class="flex justify-center">
        <form class="flex w-full flex-col gap-4" novalidate @submit.prevent="onSubmit">
            <div class="flex flex-col gap-1">
                <Label for="contact-username">{{ $gettext('Username') }}</Label>
                <Input
                    id="contact-username"
                    v-model="values.username"
                    type="text"
                    placeholder="Username"
                    :aria-invalid="error ? true : undefined"
                    aria-describedby="contact-username-error"
                />
                <p v-if="error" id="contact-username-error" class="text-meta text-destructive">
                    {{ error }}
                </p>
            </div>
            <Button type="submit" variant="secondary" class="w-fit">{{
                $gettext('Submit')
            }}</Button>
        </form>
    </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import * as yup from 'yup'
import { toast } from 'vue-sonner'
import { useGettext } from 'vue3-gettext'
import { Button } from '@/components/ui/shadcn/button'
import { Input } from '@/components/ui/shadcn/input'
import { Label } from '@/components/ui/shadcn/label'

const { $gettext } = useGettext()

const values = reactive({
    username: '',
})

const error = ref('')

const schema = yup.object({
    username: yup.string().required($gettext('Username is required')),
})

const onSubmit = async () => {
    error.value = ''

    try {
        await schema.validate({ ...values }, { abortEarly: true })
    } catch (validationError) {
        error.value = (validationError as yup.ValidationError).message
        return
    }

    toast.success($gettext('Form is submitted.'))
}
</script>
