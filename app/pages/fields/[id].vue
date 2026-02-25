<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowLeft, MapPin, Clock, Banknote, CheckCircle2, Loader2, AlertCircle, CalendarDays, Timer } from 'lucide-vue-next'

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

function formatTime(timeStr: string): string {
  if (!timeStr) return '-'
  // Handle ISO datetime like "0000-01-01T07:00:00Z" → "07:00"
  const isoMatch = timeStr.match(/T(\d{2}:\d{2})/)
  if (isoMatch?.[1]) return isoMatch[1]
  // Already in HH:MM or HH:MM:SS format
  const parts = timeStr.split(':')
  if (parts.length >= 2) return `${(parts[0] ?? '').padStart(2,'0')}:${(parts[1] ?? '').padStart(2,'0')}`
  return timeStr
}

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
  <div class="space-y-6">
    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <Loader2 class="h-8 w-8 animate-spin text-primary mb-4" />
      <p class="text-sm">Memuat detail lapangan...</p>
    </div>

    <!-- Error -->
    <Card v-else-if="error" class="border-destructive/50 bg-destructive/5">
      <CardContent class="pt-6 text-center">
        <AlertCircle class="h-10 w-10 text-destructive mx-auto mb-3" />
        <p class="text-destructive mb-4">{{ error }}</p>
        <Button variant="outline" @click="router.push('/')">
          <ArrowLeft class="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </CardContent>
    </Card>

    <!-- Field Detail -->
    <div v-else-if="field" class="space-y-6">
      <!-- Back button -->
      <Button variant="ghost" size="sm" @click="router.push('/')" class="text-muted-foreground hover:text-foreground -ml-2">
        <ArrowLeft class="mr-2 h-4 w-4" />
        Kembali ke Daftar
      </Button>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Field Info (2 cols) -->
        <div class="lg:col-span-2 space-y-5">
          <Card class="overflow-hidden">
            <!-- Color accent bar -->
            <div class="h-2 bg-linear-to-r from-primary to-primary/60" />
            <CardHeader class="pb-4">
              <div class="flex items-start justify-between gap-3">
                <div class="space-y-1">
                  <CardTitle class="text-2xl font-bold">{{ field.name }}</CardTitle>
                  <div class="flex items-center gap-1.5 text-muted-foreground text-sm">
                    <MapPin class="h-4 w-4 shrink-0" />
                    <span>{{ field.location }} — {{ field.address }}</span>
                  </div>
                </div>
                <Badge :variant="field.is_active ? 'default' : 'secondary'" class="shrink-0">
                  {{ field.is_active ? 'Aktif' : 'Tidak Aktif' }}
                </Badge>
              </div>
            </CardHeader>
            <CardContent class="space-y-5">
              <p class="text-muted-foreground leading-relaxed">{{ field.description }}</p>

              <Separator />

              <div class="grid grid-cols-2 gap-4">
                <div class="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div class="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Clock class="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p class="text-xs text-muted-foreground">Jam Operasional</p>
                    <p class="text-sm font-semibold">{{ formatTime(field.open_time) }} - {{ formatTime(field.close_time) }}</p>
                  </div>
                </div>
                <div class="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div class="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Banknote class="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p class="text-xs text-muted-foreground">Harga per Jam</p>
                    <p class="text-sm font-semibold text-primary">{{ formatPrice(field.price_per_hour) }}</p>
                  </div>
                </div>
              </div>

              <!-- Facilities -->
              <div v-if="field.facilities && field.facilities.length > 0">
                <h4 class="text-sm font-semibold mb-3">Fasilitas</h4>
                <div class="flex flex-wrap gap-2">
                  <Badge v-for="f in field.facilities" :key="f" variant="secondary" class="font-normal">
                    {{ f }}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <!-- Booking Form (1 col) -->
        <div>
          <Card class="sticky top-24 shadow-lg border-primary/10">
            <CardHeader class="pb-4">
              <CardTitle class="text-lg flex items-center gap-2">
                <CalendarDays class="h-5 w-5 text-primary" />
                Pesan Lapangan
              </CardTitle>
            </CardHeader>
            <CardContent class="space-y-4">
              <!-- Success Message -->
              <div v-if="bookingSuccess" class="flex flex-col items-center gap-3 py-4">
                <div class="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckCircle2 class="h-6 w-6 text-primary" />
                </div>
                <div class="text-center">
                  <p class="font-semibold text-primary">Booking Berhasil!</p>
                  <p class="text-sm text-muted-foreground mt-1">Mengalihkan ke halaman booking...</p>
                </div>
              </div>

              <template v-else>
                <!-- Date -->
                <div class="space-y-2">
                  <Label>Tanggal Booking</Label>
                  <Input
                    v-model="bookingDate"
                    type="date"
                    :min="today"
                  />
                </div>

                <!-- Slots Loading -->
                <div v-if="slotsLoading" class="flex items-center justify-center gap-2 py-6 text-muted-foreground text-sm">
                  <Loader2 class="h-4 w-4 animate-spin" />
                  Mengecek ketersediaan...
                </div>

                <!-- Slots -->
                <div v-else-if="slots.length > 0" class="space-y-2">
                  <Label>Pilih Jam Mulai</Label>
                  <div class="grid grid-cols-3 gap-2">
                    <button
                      v-for="(slot, i) in slots"
                      :key="i"
                      :disabled="!slot.available"
                      class="px-2 py-2 text-xs font-medium border rounded-lg transition-all duration-200"
                      :class="[
                        !slot.available
                          ? 'opacity-40 cursor-not-allowed bg-muted text-muted-foreground'
                          : selectedSlotIndex === i
                            ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25'
                            : 'hover:bg-accent hover:border-primary/30 cursor-pointer'
                      ]"
                      @click="slot.available && (selectedSlotIndex = i)"
                    >
                      {{ slot.start_time }}
                    </button>
                  </div>
                </div>

                <!-- Duration -->
                <div v-if="selectedSlot" class="space-y-2">
                  <Label>Durasi</Label>
                  <Select v-model="durationHours">
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih durasi" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="n in 5" :key="n" :value="n">{{ n }} jam</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <!-- Summary -->
                <div v-if="selectedSlot" class="rounded-xl bg-muted/50 border p-4 space-y-2.5">
                  <h4 class="text-sm font-semibold">Ringkasan Booking</h4>
                  <div class="space-y-1.5 text-sm">
                    <div class="flex justify-between">
                      <span class="text-muted-foreground">Tanggal</span>
                      <span class="font-medium">{{ bookingDate }}</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-muted-foreground">Jam Mulai</span>
                      <span class="font-medium">{{ selectedSlot.start_time }}</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-muted-foreground">Durasi</span>
                      <span class="font-medium">{{ durationHours }} jam</span>
                    </div>
                    <Separator />
                    <div class="flex justify-between text-base">
                      <span class="font-semibold">Total</span>
                      <span class="font-bold text-primary">{{ formatPrice(totalPrice) }}</span>
                    </div>
                  </div>
                </div>

                <!-- Error -->
                <div v-if="bookingError" class="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3">
                  <p class="text-sm text-destructive">{{ bookingError }}</p>
                </div>

                <!-- Submit -->
                <Button
                  class="w-full h-11"
                  :disabled="!selectedSlot || bookingLoading"
                  @click="createBooking"
                >
                  <Loader2 v-if="bookingLoading" class="mr-2 h-4 w-4 animate-spin" />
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
