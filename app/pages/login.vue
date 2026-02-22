<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'

definePageMeta({ layout: 'auth', middleware: 'guest' })

const { login } = useAuth()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  loading.value = true
  error.value = ''
  try {
    await login(form)
    const redirect = route.query.redirect as string || '/'
    await router.push(redirect)
  } catch (e: any) {
    error.value = e.message || 'Login gagal'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-background">
    <Card class="w-full max-w-md">
      <CardHeader class="text-center">
        <div class="text-3xl mb-2">⚽</div>
        <CardTitle class="text-2xl">Login</CardTitle>
        <CardDescription>Field Soccer App</CardDescription>
      </CardHeader>

      <CardContent>
        <form @submit.prevent="handleLogin" class="space-y-4">
          <div class="space-y-2">
            <label class="text-sm font-medium">Email</label>
            <Input
              v-model="form.email"
              type="email"
              required
              placeholder="email@example.com"
              autocomplete="email"
            />
          </div>

          <div class="space-y-2">
            <label class="text-sm font-medium">Password</label>
            <Input
              v-model="form.password"
              type="password"
              required
              placeholder="••••••••"
              autocomplete="current-password"
            />
          </div>

          <p v-if="error" class="text-sm text-destructive">{{ error }}</p>

          <Button type="submit" :disabled="loading" class="w-full">
            {{ loading ? 'Loading...' : 'Masuk' }}
          </Button>
        </form>
      </CardContent>

      <CardFooter class="justify-center">
        <p class="text-sm text-muted-foreground">
          Belum punya akun?
          <NuxtLink to="/register" class="text-primary font-medium hover:underline">Register</NuxtLink>
        </p>
      </CardFooter>
    </Card>
  </div>
</template>
