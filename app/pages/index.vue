<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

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
  <div>
    <h2 class="text-2xl font-bold mb-6">Daftar Lapangan</h2>

    <div v-if="loading" class="text-center py-12 text-muted-foreground">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
      Memuat lapangan...
    </div>

    <div v-else-if="error">
      <Card class="border-destructive">
        <CardContent class="pt-6 text-center text-destructive">{{ error }}</CardContent>
      </Card>
    </div>

    <div v-else-if="fields.length === 0" class="text-center py-12 text-muted-foreground">
      Belum ada lapangan tersedia.
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card
        v-for="field in fields"
        :key="field.id"
        class="hover:shadow-md transition-shadow"
      >
        <CardHeader>
          <div class="flex items-start justify-between gap-2">
            <CardTitle class="text-base">{{ field.name }}</CardTitle>
            <Badge :variant="field.is_active !== false ? 'default' : 'secondary'">
              {{ field.is_active !== false ? 'Tersedia' : 'Tidak Aktif' }}
            </Badge>
          </div>
          <CardDescription class="line-clamp-2">{{ field.description }}</CardDescription>
        </CardHeader>
        <CardContent>
          <p class="text-sm text-muted-foreground flex items-center gap-1">
            📍 {{ field.location }}
          </p>
          <p class="text-primary font-semibold mt-2">
            {{ formatPrice(field.price_per_hour) }} / jam
          </p>
        </CardContent>
        <CardFooter>
          <Button as-child class="w-full">
            <NuxtLink :to="`/fields/${field.id}`">Lihat Detail</NuxtLink>
          </Button>
        </CardFooter>
      </Card>
    </div>
  </div>
</template>
