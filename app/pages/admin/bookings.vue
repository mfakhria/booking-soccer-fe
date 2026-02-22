<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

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
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">Semua Booking (Admin)</h1>
      <Button variant="outline" size="sm" @click="fetchBookings" :disabled="loading">
        🔄 Refresh
      </Button>
    </div>

    <div v-if="loading" class="text-center py-12 text-muted-foreground">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
      Memuat booking...
    </div>

    <Card v-else-if="error" class="border-destructive">
      <CardContent class="pt-6 text-center text-destructive">{{ error }}</CardContent>
    </Card>

    <Card v-else-if="bookings.length === 0">
      <CardContent class="pt-6 text-center text-muted-foreground">Belum ada booking.</CardContent>
    </Card>

    <div v-else class="overflow-x-auto rounded-md border">
      <table class="w-full text-sm">
        <thead class="bg-muted text-muted-foreground">
          <tr>
            <th class="text-left px-4 py-3 font-medium">ID</th>
            <th class="text-left px-4 py-3 font-medium">Lapangan</th>
            <th class="text-left px-4 py-3 font-medium">Tanggal</th>
            <th class="text-left px-4 py-3 font-medium">Jam</th>
            <th class="text-left px-4 py-3 font-medium">Durasi</th>
            <th class="text-left px-4 py-3 font-medium">Total</th>
            <th class="text-left px-4 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in bookings" :key="b.id" class="border-t">
            <td class="px-4 py-3 font-mono text-xs">{{ b.id.slice(0, 8) }}...</td>
            <td class="px-4 py-3 font-medium">{{ b.field_name }}</td>
            <td class="px-4 py-3">{{ formatDate(b.booking_date) }}</td>
            <td class="px-4 py-3">{{ b.start_time }} - {{ b.end_time }}</td>
            <td class="px-4 py-3">{{ b.duration_hours }}h</td>
            <td class="px-4 py-3">{{ formatPrice(b.total_price) }}</td>
            <td class="px-4 py-3">
              <Badge :variant="statusColor(b.status)">{{ statusLabel(b.status) }}</Badge>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
