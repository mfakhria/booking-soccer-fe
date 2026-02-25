<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ClipboardList, RefreshCw, Loader2, AlertCircle, Inbox } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { apiFetch } = useApi()
const { user } = useAuth()
const router = useRouter()

watchEffect(() => {
  if (user.value && user.value.role !== 'admin') router.push('/')
})

interface Booking {
  id: string
  user_id: string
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

function formatPrice(price: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price)
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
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
    pending: 'Pending',
    confirmed: 'Confirmed',
    cancelled: 'Cancelled',
    expired: 'Expired',
    completed: 'Completed',
  }
  return map[status] || status
}

async function fetchBookings() {
  loading.value = true
  error.value = ''
  try {
    const res = await apiFetch<{ data: Booking[] }>('/api/admin/bookings')
    bookings.value = res.data || []
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(fetchBookings)
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <ClipboardList class="h-5 w-5 text-primary" />
          <h1 class="text-2xl font-bold tracking-tight">Semua Booking</h1>
        </div>
        <p class="text-sm text-muted-foreground">{{ bookings.length }} total booking</p>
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
          <Inbox class="h-7 w-7 text-muted-foreground" />
        </div>
        <p class="font-semibold mb-1">Belum ada booking</p>
        <p class="text-sm text-muted-foreground">Data booking akan muncul di sini</p>
      </CardContent>
    </Card>

    <!-- Table -->
    <Card v-else class="overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b bg-muted/50">
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">ID</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Lapangan</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Tanggal</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Jam</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Durasi</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Total</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in bookings" :key="b.id" class="border-b last:border-0 hover:bg-muted/30 transition-colors">
              <td class="px-4 py-3.5 font-mono text-xs text-muted-foreground">{{ b.id.slice(0, 8) }}...</td>
              <td class="px-4 py-3.5 font-medium">{{ b.field_name }}</td>
              <td class="px-4 py-3.5">{{ formatDate(b.booking_date) }}</td>
              <td class="px-4 py-3.5 text-muted-foreground">{{ formatTime(b.start_time) }} - {{ formatTime(b.end_time) }}</td>
              <td class="px-4 py-3.5 text-muted-foreground">{{ b.duration_hours }}h</td>
              <td class="px-4 py-3.5 font-semibold text-primary">{{ formatPrice(b.total_price) }}</td>
              <td class="px-4 py-3.5">
                <Badge :variant="statusColor(b.status)">{{ statusLabel(b.status) }}</Badge>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  </div>
</template>
