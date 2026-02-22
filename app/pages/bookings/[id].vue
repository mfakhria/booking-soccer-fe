<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const router = useRouter()
const { apiFetch } = useApi()
const { user } = useAuth()

const bookingId = route.params.id as string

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

interface Payment {
  id: string
  booking_id: string
  amount: number
  currency: string
  status: string
  snap_token: string
  snap_redirect_url: string
  payment_type: string
  paid_at: string
  created_at: string
}

const booking = ref<Booking | null>(null)
const payment = ref<Payment | null>(null)
const loading = ref(true)
const error = ref('')
const paymentLoading = ref(false)
const paymentError = ref('')
const cancellingId = ref(false)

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

function formatDateTime(dateStr: string) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('id-ID')
}

function statusColor(status: string) {
  const map: Record<string, string> = {
    pending: 'secondary',
    confirmed: 'default',
    cancelled: 'destructive',
    expired: 'outline',
    completed: 'default',
    paid: 'default',
    failed: 'destructive',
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
    paid: 'Sudah Dibayar',
    failed: 'Gagal',
  }
  return map[status] || status
}

async function fetchBooking() {
  try {
    const res = await apiFetch<{ data: Booking }>(`/api/bookings/${bookingId}`)
    booking.value = res.data
  } catch (e: any) {
    error.value = e.message
  }
}

async function fetchPayment() {
  try {
    const res = await apiFetch<{ data: Payment }>(`/api/payments/${bookingId}`)
    payment.value = res.data
  } catch {
    // No payment yet — that's fine
  }
}

async function createPayment() {
  if (!booking.value || !user.value) return
  paymentLoading.value = true
  paymentError.value = ''
  try {
    const res = await apiFetch<{ data: Payment }>('/api/payments', {
      method: 'POST',
      body: JSON.stringify({
        booking_id: booking.value.id,
        user_id: booking.value.user_id,
        amount: booking.value.total_price,
        user_email: user.value.email,
        user_name: user.value.full_name,
        field_name: booking.value.field_name,
      }),
    })
    payment.value = res.data
    // Redirect to Midtrans if snap_redirect_url exists
    if (res.data?.snap_redirect_url) {
      window.location.href = res.data.snap_redirect_url
    }
  } catch (e: any) {
    paymentError.value = e.message
  } finally {
    paymentLoading.value = false
  }
}

async function cancelBooking() {
  if (!confirm('Yakin ingin membatalkan booking ini?')) return
  cancellingId.value = true
  try {
    await apiFetch(`/api/bookings/${bookingId}/cancel`, { method: 'PUT' })
    await fetchBooking()
  } catch (e: any) {
    alert(e.message)
  } finally {
    cancellingId.value = false
  }
}

onMounted(async () => {
  await Promise.all([fetchBooking(), fetchPayment()])
  loading.value = false
})
</script>

<template>
  <div class="space-y-6">
    <Button variant="ghost" size="sm" @click="router.push('/bookings')">
      ← Kembali ke Booking
    </Button>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12 text-muted-foreground">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
      Memuat detail booking...
    </div>

    <!-- Error -->
    <Card v-else-if="error" class="border-destructive">
      <CardContent class="pt-6 text-center">
        <p class="text-destructive mb-4">{{ error }}</p>
        <Button variant="outline" @click="router.push('/bookings')">Kembali</Button>
      </CardContent>
    </Card>

    <!-- Detail -->
    <div v-else-if="booking" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Booking Info -->
      <Card>
        <CardHeader>
          <div class="flex items-center justify-between">
            <CardTitle>Detail Booking</CardTitle>
            <Badge :variant="statusColor(booking.status)">{{ statusLabel(booking.status) }}</Badge>
          </div>
        </CardHeader>
        <CardContent class="space-y-3">
          <div class="grid grid-cols-2 gap-y-3 text-sm">
            <span class="text-muted-foreground">Booking ID</span>
            <span class="font-mono text-xs break-all">{{ booking.id }}</span>

            <span class="text-muted-foreground">Lapangan</span>
            <span class="font-medium">{{ booking.field_name }}</span>

            <span class="text-muted-foreground">Tanggal</span>
            <span>{{ formatDate(booking.booking_date) }}</span>

            <span class="text-muted-foreground">Jam</span>
            <span>{{ booking.start_time }} - {{ booking.end_time }}</span>

            <span class="text-muted-foreground">Durasi</span>
            <span>{{ booking.duration_hours }} jam</span>

            <span class="text-muted-foreground">Total</span>
            <span class="font-semibold text-primary">{{ formatPrice(booking.total_price) }}</span>

            <span class="text-muted-foreground">Dibuat</span>
            <span>{{ formatDateTime(booking.created_at) }}</span>

            <span class="text-muted-foreground">Kedaluwarsa</span>
            <span>{{ formatDateTime(booking.expires_at) }}</span>
          </div>

          <!-- Actions -->
          <div class="flex gap-2 pt-4">
            <Button
              v-if="(booking.status === 'pending' || booking.status === 'confirmed')"
              variant="destructive"
              size="sm"
              :disabled="cancellingId"
              @click="cancelBooking"
            >
              {{ cancellingId ? 'Membatalkan...' : 'Batalkan Booking' }}
            </Button>
          </div>
        </CardContent>
      </Card>

      <!-- Payment Info -->
      <Card>
        <CardHeader>
          <CardTitle>Pembayaran</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <!-- Payment exists -->
          <template v-if="payment">
            <div class="grid grid-cols-2 gap-y-3 text-sm">
              <span class="text-muted-foreground">Payment ID</span>
              <span class="font-mono text-xs break-all">{{ payment.id }}</span>

              <span class="text-muted-foreground">Status</span>
              <Badge :variant="statusColor(payment.status)">{{ statusLabel(payment.status) }}</Badge>

              <span class="text-muted-foreground">Jumlah</span>
              <span class="font-semibold">{{ formatPrice(payment.amount) }}</span>

              <span class="text-muted-foreground">Metode</span>
              <span>{{ payment.payment_type || '-' }}</span>

              <span class="text-muted-foreground">Dibayar</span>
              <span>{{ formatDateTime(payment.paid_at) }}</span>
            </div>

            <!-- Pay via Midtrans -->
            <Button
              v-if="payment.status === 'pending' && payment.snap_redirect_url"
              class="w-full"
              @click="window.location.href = payment.snap_redirect_url"
            >
              Bayar Sekarang via Midtrans
            </Button>
          </template>

          <!-- No payment yet -->
          <template v-else-if="booking.status === 'pending'">
            <p class="text-sm text-muted-foreground">
              Belum ada pembayaran. Buat pembayaran untuk melanjutkan.
            </p>
            <p v-if="paymentError" class="text-sm text-destructive">{{ paymentError }}</p>
            <Button
              class="w-full"
              :disabled="paymentLoading"
              @click="createPayment"
            >
              {{ paymentLoading ? 'Memproses...' : '💳 Buat Pembayaran' }}
            </Button>
          </template>

          <template v-else>
            <p class="text-sm text-muted-foreground">Tidak ada data pembayaran.</p>
          </template>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
