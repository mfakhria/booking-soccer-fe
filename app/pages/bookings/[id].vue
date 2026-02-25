<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Loader2, AlertCircle, CreditCard, XCircle, ExternalLink, Copy, CalendarDays, Clock, Timer, Banknote, FileText, CalendarClock } from 'lucide-vue-next'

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

function formatTime(timeStr: string): string {
  if (!timeStr) return '-'
  const isoMatch = timeStr.match(/T(\d{2}:\d{2})/)
  if (isoMatch) return isoMatch[1]
  const parts = timeStr.split(':')
  if (parts.length >= 2) return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`
  return timeStr
}

function openPaymentUrl(url: string) {
  window.location.href = url
}

const pollingStatus = ref(false)

async function pollPaymentStatus(maxAttempts = 10, intervalMs = 3000) {
  pollingStatus.value = true
  let attempts = 0
  const poll = async () => {
    attempts++
    await Promise.all([fetchBooking(), fetchPayment()])
    const isDone = payment.value?.status && payment.value.status !== 'pending'
    if (!isDone && attempts < maxAttempts) {
      setTimeout(poll, intervalMs)
    } else {
      pollingStatus.value = false
      // Clean up Midtrans query params from URL
      const url = new URL(window.location.href)
      url.searchParams.delete('order_id')
      url.searchParams.delete('status_code')
      url.searchParams.delete('transaction_status')
      window.history.replaceState({}, '', url.toString())
    }
  }
  await poll()
}

onMounted(async () => {
  await Promise.all([fetchBooking(), fetchPayment()])
  loading.value = false

  // Detect redirect back from Midtrans payment gateway
  const query = new URLSearchParams(window.location.search)
  if (query.has('transaction_status') || query.has('order_id')) {
    pollPaymentStatus()
  }
})
</script>

<template>
  <div class="space-y-6">
    <Button variant="ghost" size="sm" @click="router.push('/bookings')" class="text-muted-foreground hover:text-foreground -ml-2">
      <ArrowLeft class="mr-2 h-4 w-4" />
      Kembali ke Booking
    </Button>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <Loader2 class="h-8 w-8 animate-spin text-primary mb-4" />
      <p class="text-sm">Memuat detail booking...</p>
    </div>

    <!-- Error -->
    <Card v-else-if="error" class="border-destructive/50 bg-destructive/5">
      <CardContent class="pt-6 text-center">
        <AlertCircle class="h-10 w-10 text-destructive mx-auto mb-3" />
        <p class="text-destructive mb-4">{{ error }}</p>
        <Button variant="outline" @click="router.push('/bookings')">
          <ArrowLeft class="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </CardContent>
    </Card>

    <!-- Detail -->
    <div v-else-if="booking" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Booking Info -->
      <Card class="overflow-hidden">
        <div
          class="h-1.5"
          :class="{
            'bg-yellow-500': booking.status === 'pending',
            'bg-primary': booking.status === 'confirmed' || booking.status === 'completed',
            'bg-destructive': booking.status === 'cancelled',
            'bg-muted-foreground': booking.status === 'expired',
          }"
        />
        <CardHeader>
          <div class="flex items-center justify-between">
            <CardTitle class="flex items-center gap-2">
              <FileText class="h-5 w-5 text-primary" />
              Detail Booking
            </CardTitle>
            <Badge :variant="statusColor(booking.status)">{{ statusLabel(booking.status) }}</Badge>
          </div>
        </CardHeader>
        <CardContent class="space-y-4">
          <div class="grid gap-4">
            <div class="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <div class="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Copy class="h-4 w-4 text-primary" />
              </div>
              <div class="min-w-0">
                <p class="text-xs text-muted-foreground">Booking ID</p>
                <p class="text-sm font-mono break-all">{{ booking.id }}</p>
              </div>
            </div>

            <Separator />

            <div class="grid grid-cols-2 gap-4">
              <div class="flex items-start gap-3">
                <CalendarDays class="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p class="text-xs text-muted-foreground">Lapangan</p>
                  <p class="text-sm font-medium">{{ booking.field_name }}</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <CalendarDays class="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p class="text-xs text-muted-foreground">Tanggal</p>
                  <p class="text-sm font-medium">{{ formatDate(booking.booking_date) }}</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <Clock class="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p class="text-xs text-muted-foreground">Jam</p>
                  <p class="text-sm font-medium">{{ formatTime(booking.start_time) }} - {{ formatTime(booking.end_time) }}</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <Timer class="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p class="text-xs text-muted-foreground">Durasi</p>
                  <p class="text-sm font-medium">{{ booking.duration_hours }} jam</p>
                </div>
              </div>
            </div>

            <Separator />

            <div class="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/10">
              <span class="text-sm font-medium">Total Pembayaran</span>
              <span class="text-lg font-bold text-primary">{{ formatPrice(booking.total_price) }}</span>
            </div>

            <div class="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p class="text-xs text-muted-foreground">Dibuat</p>
                <p>{{ formatDateTime(booking.created_at) }}</p>
              </div>
              <div>
                <p class="text-xs text-muted-foreground">Kedaluwarsa</p>
                <p>{{ formatDateTime(booking.expires_at) }}</p>
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div v-if="booking.status === 'pending' || booking.status === 'confirmed'" class="pt-2">
            <Button
              variant="destructive"
              size="sm"
              :disabled="cancellingId"
              @click="cancelBooking"
              class="gap-2"
            >
              <XCircle class="h-4 w-4" />
              {{ cancellingId ? 'Membatalkan...' : 'Batalkan Booking' }}
            </Button>
          </div>
        </CardContent>
      </Card>

      <!-- Payment Info -->
      <Card class="overflow-hidden">
        <div class="h-1.5 bg-linear-to-r from-blue-500 to-blue-400" />
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <CreditCard class="h-5 w-5 text-primary" />
            Pembayaran
          </CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <!-- Polling indicator after Midtrans redirect -->
          <div v-if="pollingStatus" class="flex items-center gap-3 p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-700">
            <Loader2 class="h-4 w-4 animate-spin shrink-0" />
            <p class="text-sm font-medium">Memeriksa status pembayaran...</p>
          </div>

          <!-- Payment exists -->
          <template v-if="payment">
            <div class="grid gap-4">
              <div class="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div class="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                  <Copy class="h-4 w-4 text-blue-500" />
                </div>
                <div class="min-w-0">
                  <p class="text-xs text-muted-foreground">Payment ID</p>
                  <p class="text-sm font-mono break-all">{{ payment.id }}</p>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-xs text-muted-foreground">Status</p>
                  <Badge :variant="statusColor(payment.status)" class="mt-1">{{ statusLabel(payment.status) }}</Badge>
                </div>
                <div>
                  <p class="text-xs text-muted-foreground">Jumlah</p>
                  <p class="text-sm font-semibold mt-1">{{ formatPrice(payment.amount) }}</p>
                </div>
                <div>
                  <p class="text-xs text-muted-foreground">Metode</p>
                  <p class="text-sm mt-1">{{ payment.payment_type || '-' }}</p>
                </div>
                <div>
                  <p class="text-xs text-muted-foreground">Dibayar</p>
                  <p class="text-sm mt-1">{{ formatDateTime(payment.paid_at) }}</p>
                </div>
              </div>
            </div>

            <!-- Pay via Midtrans -->
            <Button
              v-if="payment.status === 'pending' && payment.snap_redirect_url"
              class="w-full h-11 gap-2"
              @click="openPaymentUrl(payment.snap_redirect_url)"
            >
              <ExternalLink class="h-4 w-4" />
              Bayar Sekarang via Midtrans
            </Button>
          </template>

          <!-- No payment yet -->
          <template v-else-if="booking.status === 'pending'">
            <div class="flex flex-col items-center gap-4 py-6">
              <div class="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center">
                <CreditCard class="h-7 w-7 text-muted-foreground" />
              </div>
              <div class="text-center">
                <p class="font-medium mb-1">Belum Ada Pembayaran</p>
                <p class="text-sm text-muted-foreground">Buat pembayaran untuk melanjutkan booking</p>
              </div>
            </div>
            <div v-if="paymentError" class="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3">
              <p class="text-sm text-destructive">{{ paymentError }}</p>
            </div>
            <Button
              class="w-full h-11 gap-2"
              :disabled="paymentLoading"
              @click="createPayment"
            >
              <Loader2 v-if="paymentLoading" class="h-4 w-4 animate-spin" />
              <CreditCard v-else class="h-4 w-4" />
              {{ paymentLoading ? 'Memproses...' : 'Buat Pembayaran' }}
            </Button>
          </template>

          <template v-else>
            <div class="flex flex-col items-center gap-3 py-6">
              <div class="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center">
                <CreditCard class="h-7 w-7 text-muted-foreground/50" />
              </div>
              <p class="text-sm text-muted-foreground">Tidak ada data pembayaran</p>
            </div>
          </template>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
