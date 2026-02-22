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
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">Semua Pembayaran (Admin)</h1>
      <Button variant="outline" size="sm" @click="fetchPayments" :disabled="loading">
        🔄 Refresh
      </Button>
    </div>

    <div v-if="loading" class="text-center py-12 text-muted-foreground">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
      Memuat pembayaran...
    </div>

    <Card v-else-if="error" class="border-destructive">
      <CardContent class="pt-6 text-center text-destructive">{{ error }}</CardContent>
    </Card>

    <Card v-else-if="payments.length === 0">
      <CardContent class="pt-6 text-center text-muted-foreground">Belum ada pembayaran.</CardContent>
    </Card>

    <div v-else class="overflow-x-auto rounded-md border">
      <table class="w-full text-sm">
        <thead class="bg-muted text-muted-foreground">
          <tr>
            <th class="text-left px-4 py-3 font-medium">Payment ID</th>
            <th class="text-left px-4 py-3 font-medium">Booking ID</th>
            <th class="text-left px-4 py-3 font-medium">Jumlah</th>
            <th class="text-left px-4 py-3 font-medium">Metode</th>
            <th class="text-left px-4 py-3 font-medium">Status</th>
            <th class="text-left px-4 py-3 font-medium">Dibayar</th>
            <th class="text-left px-4 py-3 font-medium">Dibuat</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in payments" :key="p.id" class="border-t">
            <td class="px-4 py-3 font-mono text-xs">{{ p.id.slice(0, 8) }}...</td>
            <td class="px-4 py-3 font-mono text-xs">{{ p.booking_id.slice(0, 8) }}...</td>
            <td class="px-4 py-3 font-semibold">{{ formatPrice(p.amount) }}</td>
            <td class="px-4 py-3">{{ p.payment_type || '-' }}</td>
            <td class="px-4 py-3">
              <Badge :variant="statusColor(p.status)">{{ p.status }}</Badge>
            </td>
            <td class="px-4 py-3">{{ formatDateTime(p.paid_at) }}</td>
            <td class="px-4 py-3">{{ formatDateTime(p.created_at) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
