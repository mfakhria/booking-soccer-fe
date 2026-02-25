<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { User, Phone, Mail, Lock, Loader2 } from 'lucide-vue-next'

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
  <div class="min-h-screen flex items-center justify-center px-4">
    <div class="w-full max-w-md space-y-6">
      <!-- Logo -->
      <div class="text-center space-y-2">
        <div class="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/25">
          <span class="text-primary-foreground font-bold text-xl">FS</span>
        </div>
        <h1 class="text-2xl font-bold tracking-tight">Buat Akun Baru</h1>
        <p class="text-muted-foreground text-sm">Daftar untuk mulai booking lapangan</p>
      </div>

      <Card class="shadow-xl border-0 shadow-black/5">
        <CardContent class="pt-6">
          <form @submit.prevent="handleRegister" class="space-y-4">
            <div class="space-y-2">
              <Label for="full_name">Nama Lengkap</Label>
              <div class="relative">
                <User class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="full_name"
                  v-model="form.full_name"
                  type="text"
                  required
                  placeholder="Nama lengkap"
                  autocomplete="name"
                  class="pl-10"
                />
              </div>
            </div>

            <div class="space-y-2">
              <Label for="phone">No. HP</Label>
              <div class="relative">
                <Phone class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="phone"
                  v-model="form.phone"
                  type="tel"
                  required
                  placeholder="08xxxxxxxxxx"
                  autocomplete="tel"
                  class="pl-10"
                />
              </div>
            </div>

            <div class="space-y-2">
              <Label for="email">Email</Label>
              <div class="relative">
                <Mail class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  v-model="form.email"
                  type="email"
                  required
                  placeholder="email@example.com"
                  autocomplete="email"
                  class="pl-10"
                />
              </div>
            </div>

            <div class="space-y-2">
              <Label for="password">Password</Label>
              <div class="relative">
                <Lock class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  v-model="form.password"
                  type="password"
                  required
                  placeholder="••••••••"
                  autocomplete="new-password"
                  class="pl-10"
                />
              </div>
            </div>

            <!-- Error -->
            <div v-if="error" class="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3">
              <p class="text-sm text-destructive">{{ error }}</p>
            </div>

            <Button type="submit" :disabled="loading" class="w-full h-11">
              <Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />
              {{ loading ? 'Memproses...' : 'Daftar Sekarang' }}
            </Button>
          </form>
        </CardContent>

        <CardFooter class="justify-center pb-6">
          <p class="text-sm text-muted-foreground">
            Sudah punya akun?
            <NuxtLink to="/login" class="text-primary font-semibold hover:underline underline-offset-4">
              Masuk
            </NuxtLink>
          </p>
        </CardFooter>
      </Card>
    </div>
  </div>
</template>
