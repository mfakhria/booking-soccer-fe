<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { CheckCircle2, XCircle, Clock, ArrowRight, Home } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const router = useRouter()

const orderId = computed(() => route.query.order_id as string || '')
const statusCode = computed(() => route.query.status_code as string || '')
const transactionStatus = computed(() => route.query.transaction_status as string || '')

const isSuccess = computed(() =>
  transactionStatus.value === 'settlement' || transactionStatus.value === 'capture'
)
const isPending = computed(() =>
  transactionStatus.value === 'pending'
)
const isFailed = computed(() =>
  ['deny', 'cancel', 'expire', 'failure'].includes(transactionStatus.value)
)

// Extract booking ID from order_id format: BK-{bookingId}-{timestamp}
const bookingId = computed(() => {
  if (!orderId.value) return null
  const parts = orderId.value.split('-')
  // BK-xxxxxxxx-timestamp → parts[1] is the short booking ID prefix
  return parts.length >= 2 ? parts[1] : null
})

function formatOrderId(id: string) {
  return id ? id.toUpperCase() : '-'
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-background px-4">
    <Card class="w-full max-w-md text-center shadow-lg">
      <CardHeader class="pb-4">
        <!-- Success -->
        <template v-if="isSuccess">
          <div class="flex justify-center mb-4">
            <CheckCircle2 class="w-20 h-20 text-green-500" />
          </div>
          <CardTitle class="text-2xl text-green-600">Pembayaran Berhasil!</CardTitle>
          <CardDescription class="text-base mt-1">
            Terima kasih! Booking lapangan kamu sudah dikonfirmasi.
          </CardDescription>
        </template>

        <!-- Pending -->
        <template v-else-if="isPending">
          <div class="flex justify-center mb-4">
            <Clock class="w-20 h-20 text-yellow-500" />
          </div>
          <CardTitle class="text-2xl text-yellow-600">Menunggu Pembayaran</CardTitle>
          <CardDescription class="text-base mt-1">
            Pembayaran kamu sedang diproses. Kami akan mengkonfirmasi setelah pembayaran diterima.
          </CardDescription>
        </template>

        <!-- Failed -->
        <template v-else-if="isFailed">
          <div class="flex justify-center mb-4">
            <XCircle class="w-20 h-20 text-destructive" />
          </div>
          <CardTitle class="text-2xl text-destructive">Pembayaran Gagal</CardTitle>
          <CardDescription class="text-base mt-1">
            Pembayaran tidak berhasil. Silakan coba lagi atau hubungi bantuan.
          </CardDescription>
        </template>

        <!-- Unknown -->
        <template v-else>
          <div class="flex justify-center mb-4">
            <Clock class="w-20 h-20 text-muted-foreground" />
          </div>
          <CardTitle class="text-2xl">Status Pembayaran</CardTitle>
          <CardDescription class="text-base mt-1">
            Status pembayaran sedang diverifikasi.
          </CardDescription>
        </template>
      </CardHeader>

      <CardContent class="space-y-4">
        <!-- Order Details -->
        <div class="bg-muted rounded-lg p-4 text-left space-y-2 text-sm">
          <div class="flex justify-between">
            <span class="text-muted-foreground">Order ID</span>
            <span class="font-mono font-medium">{{ formatOrderId(orderId) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-muted-foreground">Status Transaksi</span>
            <span
              class="font-semibold capitalize"
              :class="{
                'text-green-600': isSuccess,
                'text-yellow-600': isPending,
                'text-destructive': isFailed,
              }"
            >
              {{ transactionStatus || '-' }}
            </span>
          </div>
          <div class="flex justify-between">
            <span class="text-muted-foreground">Kode Status</span>
            <span class="font-medium">{{ statusCode || '-' }}</span>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex flex-col gap-3 pt-2">
          <Button
            v-if="isSuccess || isPending"
            class="w-full"
            @click="router.push('/bookings')"
          >
            <ArrowRight class="w-4 h-4 mr-2" />
            Lihat Booking Saya
          </Button>

          <Button
            v-if="isFailed"
            class="w-full"
            @click="router.push('/bookings')"
          >
            <ArrowRight class="w-4 h-4 mr-2" />
            Coba Lagi
          </Button>

          <Button
            variant="outline"
            class="w-full"
            @click="router.push('/')"
          >
            <Home class="w-4 h-4 mr-2" />
            Kembali ke Beranda
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
