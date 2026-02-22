<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const router = useRouter()
const { apiFetch } = useApi()
const { user } = useAuth()

const fieldId = route.params.id as string

interface FieldDetail {
  id: string
  name: string
  description: string
  location: string
  address: string
  price_per_hour: number
  facilities: string[]
  open_time: string
  close_time: string
  is_active: boolean
  images: { id: string; image_url: string; is_primary: boolean }[]
}

interface SlotInfo {
  start_time: string
  end_time: string
  available: boolean
}

const field = ref<FieldDetail | null>(null)
const slots = ref<SlotInfo[]>([])
const loading = ref(true)
const slotsLoading = ref(false)
const error = ref('')
const bookingError = ref('')
const bookingSuccess = ref(false)
const bookingLoading = ref(false)

// Booking form
const bookingDate = ref('')
const selectedSlotIndex = ref<number | null>(null)
const durationHours = ref(1)

// Set min date to today
const today = new Date().toISOString().split('T')[0]

onMounted(async () => {
  try {
    const res = await apiFetch<{ data: FieldDetail }>(`/api/fields/${fieldId}`)
    field.value = res.data
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})

async function checkAvailability() {
  if (!bookingDate.value) return
  slotsLoading.value = true
  slots.value = []
  selectedSlotIndex.value = null
  try {
    const res = await apiFetch<{ data: { slots: SlotInfo[] } }>(
      `/api/fields/${fieldId}/availability?date=${bookingDate.value}`
    )
    slots.value = res.data?.slots || []
  } catch (e: any) {
    bookingError.value = e.message
  } finally {
    slotsLoading.value = false
  }
}

const selectedSlot = computed(() => {
  if (selectedSlotIndex.value === null) return null
  return slots.value[selectedSlotIndex.value]
})

const totalPrice = computed(() => {
  if (!field.value) return 0
  return field.value.price_per_hour * durationHours.value
})

function formatPrice(price: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price)
}

async function createBooking() {
  if (!field.value || !selectedSlot.value || !bookingDate.value) return
  bookingLoading.value = true
  bookingError.value = ''
  try {
    await apiFetch('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        field_id: field.value.id,
        field_name: field.value.name,
        booking_date: bookingDate.value,
        start_time: selectedSlot.value.start_time,
        duration_hours: durationHours.value,
        price_per_hour: field.value.price_per_hour,
      }),
    })
    bookingSuccess.value = true
    setTimeout(() => router.push('/bookings'), 2000)
  } catch (e: any) {
    bookingError.value = e.message
  } finally {
    bookingLoading.value = false
  }
}

watch(bookingDate, () => {
  if (bookingDate.value) checkAvailability()
})
</script>

<template>
  <div>
    <!-- Loading -->
    <div v-if="loading" class="text-center py-12 text-muted-foreground">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
      Memuat detail lapangan...
    </div>

    <!-- Error -->
    <Card v-else-if="error" class="border-destructive">
      <CardContent class="pt-6 text-center">
        <p class="text-destructive mb-4">{{ error }}</p>
        <Button variant="outline" @click="router.push('/')">Kembali</Button>
      </CardContent>
    </Card>

    <!-- Field Detail -->
    <div v-else-if="field" class="space-y-6">
      <!-- Back button -->
      <Button variant="ghost" size="sm" @click="router.push('/')">
        ← Kembali ke Daftar
      </Button>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Field Info (2 cols) -->
        <div class="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <div class="flex items-start justify-between gap-2">
                <div>
                  <CardTitle class="text-2xl">{{ field.name }}</CardTitle>
                  <CardDescription class="mt-1">📍 {{ field.location }} — {{ field.address }}</CardDescription>
                </div>
                <Badge :variant="field.is_active ? 'default' : 'secondary'" class="shrink-0">
                  {{ field.is_active ? 'Aktif' : 'Tidak Aktif' }}
                </Badge>
              </div>
            </CardHeader>
            <CardContent class="space-y-4">
              <p class="text-muted-foreground">{{ field.description }}</p>

              <div class="flex flex-wrap gap-4 text-sm">
                <div class="flex items-center gap-1">
                  🕐 <span>{{ field.open_time }} - {{ field.close_time }}</span>
                </div>
                <div class="flex items-center gap-1 text-primary font-semibold">
                  💰 {{ formatPrice(field.price_per_hour) }} / jam
                </div>
              </div>

              <!-- Facilities -->
              <div v-if="field.facilities && field.facilities.length > 0">
                <h4 class="text-sm font-medium mb-2">Fasilitas:</h4>
                <div class="flex flex-wrap gap-2">
                  <Badge v-for="f in field.facilities" :key="f" variant="secondary">
                    {{ f }}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <!-- Booking Form (1 col) -->
        <div class="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle class="text-lg">Pesan Lapangan</CardTitle>
            </CardHeader>
            <CardContent class="space-y-4">
              <!-- Success Message -->
              <div v-if="bookingSuccess" class="p-4 bg-primary/10 text-primary rounded-md text-sm text-center">
                ✅ Booking berhasil! Mengalihkan ke halaman booking...
              </div>

              <template v-else>
                <!-- Date -->
                <div class="space-y-2">
                  <label class="text-sm font-medium">Tanggal</label>
                  <Input
                    v-model="bookingDate"
                    type="date"
                    :min="today"
                  />
                </div>

                <!-- Slots -->
                <div v-if="slotsLoading" class="text-center py-4 text-muted-foreground text-sm">
                  Mengecek ketersediaan...
                </div>

                <div v-else-if="slots.length > 0" class="space-y-2">
                  <label class="text-sm font-medium">Jam Mulai</label>
                  <div class="grid grid-cols-3 gap-2">
                    <button
                      v-for="(slot, i) in slots"
                      :key="i"
                      :disabled="!slot.available"
                      class="px-2 py-1.5 text-xs border rounded-md transition-colors"
                      :class="[
                        !slot.available
                          ? 'opacity-40 cursor-not-allowed bg-muted'
                          : selectedSlotIndex === i
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'hover:bg-accent cursor-pointer'
                      ]"
                      @click="slot.available && (selectedSlotIndex = i)"
                    >
                      {{ slot.start_time }}
                    </button>
                  </div>
                </div>

                <!-- Duration -->
                <div v-if="selectedSlot" class="space-y-2">
                  <label class="text-sm font-medium">Durasi (jam)</label>
                  <select
                    v-model="durationHours"
                    class="w-full px-3 py-2 border rounded-md text-sm bg-background"
                  >
                    <option v-for="n in 5" :key="n" :value="n">{{ n }} jam</option>
                  </select>
                </div>

                <!-- Summary -->
                <div v-if="selectedSlot" class="p-3 bg-muted rounded-md space-y-1 text-sm">
                  <div class="flex justify-between">
                    <span class="text-muted-foreground">Tanggal</span>
                    <span class="font-medium">{{ bookingDate }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-muted-foreground">Jam</span>
                    <span class="font-medium">{{ selectedSlot.start_time }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-muted-foreground">Durasi</span>
                    <span class="font-medium">{{ durationHours }} jam</span>
                  </div>
                  <hr class="border-border" />
                  <div class="flex justify-between font-semibold">
                    <span>Total</span>
                    <span class="text-primary">{{ formatPrice(totalPrice) }}</span>
                  </div>
                </div>

                <!-- Error -->
                <p v-if="bookingError" class="text-sm text-destructive">{{ bookingError }}</p>

                <!-- Submit -->
                <Button
                  class="w-full"
                  :disabled="!selectedSlot || bookingLoading"
                  @click="createBooking"
                >
                  {{ bookingLoading ? 'Memproses...' : 'Buat Booking' }}
                </Button>
              </template>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  </div>
</template>
