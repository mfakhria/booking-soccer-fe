<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CreditCard, RefreshCw, Loader2, AlertCircle, Inbox } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { apiFetch } = useApi()
const { user } = useAuth()
const router = useRouter()

watchEffect(() => {
  if (user.value && user.value.role !== 'admin') router.push('/')
})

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

const payments = ref<Payment[]>([])
const loading = ref(true)
const error = ref('')

function formatPrice(price: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price)
}

function formatDateTime(d: string) {
  if (!d) return '-'
  return new Date(d).toLocaleString('id-ID')
}

function statusColor(status: string) {
  const map: Record<string, string> = {
    pending: 'secondary',
    paid: 'default',
    failed: 'destructive',
    expired: 'outline',
    refunded: 'outline',
  }
  return (map[status] || 'secondary') as any
}

async function fetchPayments() {
  loading.value = true
  error.value = ''
  try {
    const res = await apiFetch<{ data: Payment[] }>('/api/admin/payments')
    payments.value = res.data || []
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(fetchPayments)
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <CreditCard class="h-5 w-5 text-primary" />
          <h1 class="text-2xl font-bold tracking-tight">Semua Pembayaran</h1>
        </div>
        <p class="text-sm text-muted-foreground">{{ payments.length }} total pembayaran</p>
      </div>
      <Button variant="outline" size="sm" @click="fetchPayments" :disabled="loading" class="gap-2">
        <RefreshCw class="h-4 w-4" :class="loading && 'animate-spin'" />
        Refresh
      </Button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <Loader2 class="h-8 w-8 animate-spin text-primary mb-4" />
      <p class="text-sm">Memuat pembayaran...</p>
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
    <Card v-else-if="payments.length === 0" class="border-dashed">
      <CardContent class="flex flex-col items-center justify-center py-16">
        <div class="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <Inbox class="h-7 w-7 text-muted-foreground" />
        </div>
        <p class="font-semibold mb-1">Belum ada pembayaran</p>
        <p class="text-sm text-muted-foreground">Data pembayaran akan muncul di sini</p>
      </CardContent>
    </Card>

    <!-- Table -->
    <Card v-else class="overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b bg-muted/50">
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Payment ID</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Booking ID</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Jumlah</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Metode</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Status</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Dibayar</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Dibuat</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in payments" :key="p.id" class="border-b last:border-0 hover:bg-muted/30 transition-colors">
              <td class="px-4 py-3.5 font-mono text-xs text-muted-foreground">{{ p.id.slice(0, 8) }}...</td>
              <td class="px-4 py-3.5 font-mono text-xs text-muted-foreground">{{ p.booking_id.slice(0, 8) }}...</td>
              <td class="px-4 py-3.5 font-semibold text-primary">{{ formatPrice(p.amount) }}</td>
              <td class="px-4 py-3.5">{{ p.payment_type || '-' }}</td>
              <td class="px-4 py-3.5">
                <Badge :variant="statusColor(p.status)">{{ p.status }}</Badge>
              </td>
              <td class="px-4 py-3.5 text-muted-foreground">{{ formatDateTime(p.paid_at) }}</td>
              <td class="px-4 py-3.5 text-muted-foreground">{{ formatDateTime(p.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  </div>
</template>
