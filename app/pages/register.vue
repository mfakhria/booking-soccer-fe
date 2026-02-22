<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'

definePageMeta({ layout: 'auth', middleware: 'guest' })

const { register } = useAuth()
const router = useRouter()

const form = reactive({ full_name: '', email: '', password: '', phone: '' })
const loading = ref(false)
const error = ref('')

async function handleRegister() {
  loading.value = true
  error.value = ''
  try {
    await register(form)
    await router.push('/')
  } catch (e: any) {
    error.value = e.message || 'Registrasi gagal'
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
        <CardTitle class="text-2xl">Register</CardTitle>
        <CardDescription>Buat akun baru Field Soccer</CardDescription>
      </CardHeader>

      <CardContent>
        <form @submit.prevent="handleRegister" class="space-y-4">
          <div class="space-y-2">
            <label class="text-sm font-medium">Nama Lengkap</label>
            <Input
              v-model="form.full_name"
              type="text"
              required
              placeholder="Nama lengkap"
              autocomplete="name"
            />
          </div>

          <div class="space-y-2">
            <label class="text-sm font-medium">No. HP</label>
            <Input
              v-model="form.phone"
              type="tel"
              required
              placeholder="08xxxxxxxxxx"
              autocomplete="tel"
            />
          </div>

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
              autocomplete="new-password"
            />
          </div>

          <p v-if="error" class="text-sm text-destructive">{{ error }}</p>

          <Button type="submit" :disabled="loading" class="w-full">
            {{ loading ? 'Loading...' : 'Daftar Sekarang' }}
          </Button>
        </form>
      </CardContent>

      <CardFooter class="justify-center">
        <p class="text-sm text-muted-foreground">
          Sudah punya akun?
          <NuxtLink to="/login" class="text-primary font-medium hover:underline">Login</NuxtLink>
        </p>
      </CardFooter>
    </Card>
  </div>
</template>
