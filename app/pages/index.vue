<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { MapPin, Clock, Loader2, AlertCircle, SearchX, ArrowRight } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { apiFetch } = useApi()

interface Field {
  id: string
  name: string
  description: string
  price_per_hour: number
  location: string
  is_active?: boolean
}

const fields = ref<Field[]>([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const res = await apiFetch<{ data: Field[] }>('/api/fields')
    fields.value = res.data || []
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})

function formatPrice(price: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price)
}
</script>

<template>
  <div class="space-y-8">
    <!-- Hero Section -->
    <div class="relative overflow-hidden rounded-2xl bg-linear-to-br from-primary/10 via-primary/5 to-transparent border p-8 sm:p-10">
      <div class="relative z-10">
        <Badge variant="secondary" class="mb-4">Booking Online</Badge>
        <h1 class="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
          Temukan Lapangan <span class="text-primary">Terbaik</span>
        </h1>
        <p class="text-muted-foreground max-w-lg text-base sm:text-lg">
          Pesan lapangan futsal favoritmu dengan mudah dan cepat. Pilih waktu, bayar online, langsung main!
        </p>
      </div>
      <!-- Decorative circle -->
      <div class="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-primary/5" />
      <div class="absolute -right-8 -bottom-8 h-40 w-40 rounded-full bg-primary/5" />
    </div>

    <!-- Section Header -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-xl font-semibold">Daftar Lapangan</h2>
        <p class="text-sm text-muted-foreground mt-0.5">{{ fields.length }} lapangan tersedia</p>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <Loader2 class="h-8 w-8 animate-spin text-primary mb-4" />
      <p class="text-sm">Memuat daftar lapangan...</p>
    </div>

    <!-- Error -->
    <div v-else-if="error">
      <Card class="border-destructive/50 bg-destructive/5">
        <CardContent class="pt-6">
          <div class="flex items-center gap-3 text-destructive">
            <AlertCircle class="h-5 w-5 shrink-0" />
            <p class="text-sm">{{ error }}</p>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Empty -->
    <div v-else-if="fields.length === 0" class="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <SearchX class="h-12 w-12 mb-4 text-muted-foreground/50" />
      <p class="font-medium">Belum ada lapangan tersedia</p>
      <p class="text-sm mt-1">Silakan cek kembali nanti</p>
    </div>

    <!-- Fields Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      <Card
        v-for="field in fields"
        :key="field.id"
        class="group overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5"
      >
        <!-- Color accent bar -->
        <div class="h-1.5 bg-linear-to-r from-primary to-primary/60" />

        <CardHeader class="pb-3">
          <div class="flex items-start justify-between gap-3">
            <CardTitle class="text-base leading-snug">{{ field.name }}</CardTitle>
            <Badge
              :variant="field.is_active !== false ? 'default' : 'secondary'"
              class="shrink-0 text-xs"
            >
              {{ field.is_active !== false ? 'Tersedia' : 'Tidak Aktif' }}
            </Badge>
          </div>
          <CardDescription class="line-clamp-2 mt-1">{{ field.description }}</CardDescription>
        </CardHeader>

        <CardContent class="pb-3">
          <div class="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin class="h-3.5 w-3.5 shrink-0" />
            <span class="truncate">{{ field.location }}</span>
          </div>
          <Separator class="my-3" />
          <p class="text-lg font-bold text-primary">
            {{ formatPrice(field.price_per_hour) }}
            <span class="text-xs font-normal text-muted-foreground">/ jam</span>
          </p>
        </CardContent>

        <CardFooter class="pt-0">
          <Button as-child class="w-full group-hover:shadow-md transition-shadow">
            <NuxtLink :to="`/fields/${field.id}`" class="flex items-center justify-center gap-2">
              Lihat Detail
              <ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </NuxtLink>
          </Button>
        </CardFooter>
      </Card>
    </div>
  </div>
</template>
