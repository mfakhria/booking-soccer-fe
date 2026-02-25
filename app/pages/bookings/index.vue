<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { CalendarDays, Clock, Banknote, RefreshCw, Loader2, AlertCircle, Search, Eye, CreditCard, XCircle } from 'lucide-vue-next'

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

function formatTime(timeStr: string): string {
  if (!timeStr) return '-'
  const isoMatch = timeStr.match(/T(\d{2}:\d{2})/)
  if (isoMatch) return isoMatch[1]
  const parts = timeStr.split(':')
  if (parts.length >= 2) return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`
  return timeStr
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
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Booking Saya</h1>
        <p class="text-sm text-muted-foreground mt-0.5">Kelola semua pemesanan lapanganmu</p>
      </div>
      <Button variant="outline" size="sm" @click="fetchBookings" :disabled="loading" class="gap-2">
        <RefreshCw class="h-4 w-4" :class="loading && 'animate-spin'" />
        Refresh
      </Button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <Loader2 class="h-8 w-8 animate-spin text-primary mb-4" />
      <p class="text-sm">Memuat booking...</p>
    </div>

    <!-- Error -->
    <Card v-else-if="error" class="border-destructive/50 bg-destructive/5">
      <CardContent class="pt-6">
        <div class="flex items-center gap-3 text-destructive">
          <AlertCircle class="h-5 w-5 shrink-0" />
          <p class="text-sm">{{ error }}</p>
        </div>
      </CardContent>
    </Card>

    <!-- Empty -->
    <Card v-else-if="bookings.length === 0" class="border-dashed">
      <CardContent class="flex flex-col items-center justify-center py-16">
        <div class="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <Search class="h-7 w-7 text-muted-foreground" />
        </div>
        <p class="font-semibold mb-1">Belum ada booking</p>
        <p class="text-sm text-muted-foreground mb-4">Mulai pesan lapangan untuk bermain bersama teman</p>
        <Button @click="router.push('/')">Cari Lapangan</Button>
      </CardContent>
    </Card>

    <!-- Booking List -->
    <div v-else class="space-y-4">
      <Card
        v-for="b in bookings"
        :key="b.id"
        class="overflow-hidden transition-all duration-200 hover:shadow-md"
      >
        <!-- Status color bar -->
        <div
          class="h-1"
          :class="{
            'bg-yellow-500': b.status === 'pending',
            'bg-primary': b.status === 'confirmed' || b.status === 'completed',
            'bg-destructive': b.status === 'cancelled',
            'bg-muted-foreground': b.status === 'expired',
          }"
        />
        <CardContent class="pt-5 pb-5">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div class="space-y-3 flex-1 min-w-0">
              <div class="flex items-center gap-2.5 flex-wrap">
                <h3 class="font-semibold text-lg">{{ b.field_name }}</h3>
                <Badge :variant="statusColor(b.status)">{{ statusLabel(b.status) }}</Badge>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
                <div class="flex items-center gap-2 text-muted-foreground">
                  <CalendarDays class="h-4 w-4 shrink-0" />
                  <span class="truncate">{{ formatDate(b.booking_date) }}</span>
                </div>
                <div class="flex items-center gap-2 text-muted-foreground">
                  <Clock class="h-4 w-4 shrink-0" />
                  <span>{{ formatTime(b.start_time) }} - {{ formatTime(b.end_time) }} ({{ b.duration_hours }} jam)</span>
                </div>
                <div class="flex items-center gap-2 font-semibold text-primary">
                  <Banknote class="h-4 w-4 shrink-0" />
                  <span>{{ formatPrice(b.total_price) }}</span>
                </div>
              </div>
            </div>
            <div class="flex gap-2 shrink-0 self-start">
              <Button
                size="sm"
                variant="outline"
                @click="router.push(`/bookings/${b.id}`)"
                class="gap-1.5"
              >
                <Eye class="h-3.5 w-3.5" />
                Detail
              </Button>
              <Button
                v-if="b.status === 'pending'"
                size="sm"
                @click="router.push(`/bookings/${b.id}`)"
                class="gap-1.5"
              >
                <CreditCard class="h-3.5 w-3.5" />
                Bayar
              </Button>
              <Button
                v-if="b.status === 'pending' || b.status === 'confirmed'"
                size="sm"
                variant="destructive"
                :disabled="cancellingId === b.id"
                @click="cancelBooking(b.id)"
                class="gap-1.5"
              >
                <XCircle class="h-3.5 w-3.5" />
                {{ cancellingId === b.id ? '...' : 'Batal' }}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
