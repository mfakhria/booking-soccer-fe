<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

definePageMeta({ middleware: 'auth' })

const router = useRouter()
const { apiFetch } = useApi()

interface Booking {
  id: string
  field_id: string
  field_name: string
  booking_date: string
  start_time: string
  end_time: string
  duration_hours: number
  total_price: number
  status: string
  expires_at: string
  created_at: string
}

const bookings = ref<Booking[]>([])
const loading = ref(true)
const error = ref('')
const cancellingId = ref<string | null>(null)

function formatPrice(price: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price)
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function statusColor(status: string) {
  const map: Record<string, string> = {
    pending: 'secondary',
    confirmed: 'default',
    cancelled: 'destructive',
    expired: 'outline',
    completed: 'default',
  }
  return (map[status] || 'secondary') as any
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    pending: 'Menunggu Pembayaran',
    confirmed: 'Dikonfirmasi',
    cancelled: 'Dibatalkan',
    expired: 'Kedaluwarsa',
    completed: 'Selesai',
  }
  return map[status] || status
}

async function fetchBookings() {
  loading.value = true
  error.value = ''
  try {
    const res = await apiFetch<{ data: Booking[] }>('/api/bookings')
    bookings.value = res.data || []
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function cancelBooking(id: string) {
  if (!confirm('Yakin ingin membatalkan booking ini?')) return
  cancellingId.value = id
  try {
    await apiFetch(`/api/bookings/${id}/cancel`, { method: 'PUT' })
    await fetchBookings()
  } catch (e: any) {
    alert(e.message)
  } finally {
    cancellingId.value = null
  }
}

onMounted(fetchBookings)
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">Booking Saya</h1>
      <Button variant="outline" size="sm" @click="fetchBookings" :disabled="loading">
        {{ loading ? 'Memuat...' : '🔄 Refresh' }}
      </Button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12 text-muted-foreground">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
      Memuat booking...
    </div>

    <!-- Error -->
    <Card v-else-if="error" class="border-destructive">
      <CardContent class="pt-6 text-center">
        <p class="text-destructive">{{ error }}</p>
      </CardContent>
    </Card>

    <!-- Empty -->
    <Card v-else-if="bookings.length === 0">
      <CardContent class="pt-6 text-center">
        <p class="text-muted-foreground mb-4">Belum ada booking.</p>
        <Button @click="router.push('/')">Cari Lapangan</Button>
      </CardContent>
    </Card>

    <!-- Booking List -->
    <div v-else class="space-y-4">
      <Card v-for="b in bookings" :key="b.id" class="overflow-hidden">
        <CardContent class="pt-6">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <h3 class="font-semibold text-lg">{{ b.field_name }}</h3>
                <Badge :variant="statusColor(b.status)">{{ statusLabel(b.status) }}</Badge>
              </div>
              <p class="text-sm text-muted-foreground">
                📅 {{ formatDate(b.booking_date) }}
              </p>
              <p class="text-sm text-muted-foreground">
                🕐 {{ b.start_time }} - {{ b.end_time }} ({{ b.duration_hours }} jam)
              </p>
              <p class="text-sm font-semibold text-primary">
                💰 {{ formatPrice(b.total_price) }}
              </p>
            </div>
            <div class="flex gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                @click="router.push(`/bookings/${b.id}`)"
              >
                Detail
              </Button>
              <Button
                v-if="b.status === 'pending'"
                size="sm"
                @click="router.push(`/bookings/${b.id}`)"
              >
                Bayar
              </Button>
              <Button
                v-if="b.status === 'pending' || b.status === 'confirmed'"
                size="sm"
                variant="destructive"
                :disabled="cancellingId === b.id"
                @click="cancelBooking(b.id)"
              >
                {{ cancellingId === b.id ? '...' : 'Batal' }}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
