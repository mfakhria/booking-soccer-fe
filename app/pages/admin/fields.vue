<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Plus, Loader2, AlertCircle, Pencil, Trash2, Shield } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { apiFetch } = useApi()
const { user } = useAuth()
const router = useRouter()

// Redirect non-admin
watchEffect(() => {
  if (user.value && user.value.role !== 'admin') router.push('/')
})

interface Field {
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

const fields = ref<Field[]>([])
const loading = ref(true)
const error = ref('')

// Modal state
const showModal = ref(false)
const editingField = ref<Field | null>(null)
const saving = ref(false)
const saveError = ref('')
const deleting = ref<string | null>(null)

// Form
const form = reactive({
  name: '',
  description: '',
  location: '',
  address: '',
  price_per_hour: 0,
  facilities: '',
  open_time: '08:00',
  close_time: '22:00',
  is_active: true,
})

function formatPrice(price: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price)
}

function formatTime(timeStr: string): string {
  if (!timeStr) return '-'
  const isoMatch = timeStr.match(/T(\d{2}:\d{2})/)
  if (isoMatch?.[1]) return isoMatch[1]
  const parts = timeStr.split(':')
  if (parts.length >= 2) return `${(parts[0] ?? '').padStart(2, '0')}:${(parts[1] ?? '').padStart(2, '0')}`
  return timeStr
}

async function fetchFields() {
  loading.value = true
  error.value = ''
  try {
    const res = await apiFetch<{ data: Field[] }>('/api/fields')
    fields.value = res.data || []
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingField.value = null
  form.name = ''
  form.description = ''
  form.location = ''
  form.address = ''
  form.price_per_hour = 0
  form.facilities = ''
  form.open_time = '08:00'
  form.close_time = '22:00'
  form.is_active = true
  saveError.value = ''
  showModal.value = true
}

function openEdit(f: Field) {
  editingField.value = f
  form.name = f.name
  form.description = f.description
  form.location = f.location
  form.address = f.address
  form.price_per_hour = f.price_per_hour
  form.facilities = (f.facilities || []).join(', ')
  form.open_time = formatTime(f.open_time)
  form.close_time = formatTime(f.close_time)
  form.is_active = f.is_active
  saveError.value = ''
  showModal.value = true
}

async function saveField() {
  saving.value = true
  saveError.value = ''

  const facilities = form.facilities
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)

  try {
    if (editingField.value) {
      await apiFetch(`/api/fields/${editingField.value.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          location: form.location,
          address: form.address,
          price_per_hour: Number(form.price_per_hour),
          facilities,
          open_time: form.open_time,
          close_time: form.close_time,
          is_active: form.is_active,
        }),
      })
    } else {
      await apiFetch('/api/fields', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          location: form.location,
          address: form.address,
          price_per_hour: Number(form.price_per_hour),
          facilities,
          open_time: form.open_time,
          close_time: form.close_time,
        }),
      })
    }
    showModal.value = false
    await fetchFields()
  } catch (e: any) {
    saveError.value = e.message
  } finally {
    saving.value = false
  }
}

async function deleteField(id: string) {
  if (!confirm('Yakin ingin menghapus lapangan ini?')) return
  deleting.value = id
  try {
    await apiFetch(`/api/fields/${id}`, { method: 'DELETE' })
    await fetchFields()
  } catch (e: any) {
    alert(e.message)
  } finally {
    deleting.value = null
  }
}

onMounted(fetchFields)
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <Shield class="h-5 w-5 text-primary" />
          <h1 class="text-2xl font-bold tracking-tight">Kelola Lapangan</h1>
        </div>
        <p class="text-sm text-muted-foreground">Tambah, edit, atau hapus data lapangan</p>
      </div>
      <Button @click="openCreate" class="gap-2">
        <Plus class="h-4 w-4" />
        Tambah Lapangan
      </Button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <Loader2 class="h-8 w-8 animate-spin text-primary mb-4" />
      <p class="text-sm">Memuat lapangan...</p>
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
    <Card v-else-if="fields.length === 0" class="border-dashed">
      <CardContent class="flex flex-col items-center justify-center py-16">
        <div class="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <Plus class="h-7 w-7 text-muted-foreground" />
        </div>
        <p class="font-semibold mb-1">Belum ada lapangan</p>
        <p class="text-sm text-muted-foreground mb-4">Tambahkan lapangan pertama untuk memulai</p>
        <Button @click="openCreate" class="gap-2">
          <Plus class="h-4 w-4" />
          Tambah Lapangan
        </Button>
      </CardContent>
    </Card>

    <!-- Table -->
    <Card v-else class="overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b bg-muted/50">
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Nama</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Lokasi</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Harga/Jam</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Jam Buka</th>
              <th class="text-left px-4 py-3.5 font-medium text-muted-foreground">Status</th>
              <th class="text-right px-4 py-3.5 font-medium text-muted-foreground">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in fields" :key="f.id" class="border-b last:border-0 hover:bg-muted/30 transition-colors">
              <td class="px-4 py-3.5 font-medium">{{ f.name }}</td>
              <td class="px-4 py-3.5 text-muted-foreground">{{ f.location }}</td>
              <td class="px-4 py-3.5 font-semibold text-primary">{{ formatPrice(f.price_per_hour) }}</td>
              <td class="px-4 py-3.5 text-muted-foreground">{{ formatTime(f.open_time) }} - {{ formatTime(f.close_time) }}</td>
              <td class="px-4 py-3.5">
                <Badge :variant="f.is_active ? 'default' : 'secondary'">
                  {{ f.is_active ? 'Aktif' : 'Nonaktif' }}
                </Badge>
              </td>
              <td class="px-4 py-3.5 text-right">
                <div class="flex justify-end gap-2">
                  <Button size="sm" variant="outline" @click="openEdit(f)" class="gap-1.5 h-8">
                    <Pencil class="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    :disabled="deleting === f.id"
                    @click="deleteField(f.id)"
                    class="gap-1.5 h-8"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                    {{ deleting === f.id ? '...' : 'Hapus' }}
                  </Button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <!-- Dialog Modal -->
    <Dialog v-model:open="showModal">
      <DialogContent class="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{{ editingField ? 'Edit Lapangan' : 'Tambah Lapangan' }}</DialogTitle>
        </DialogHeader>

        <form class="space-y-4 py-2" @submit.prevent="saveField">
          <div class="space-y-2">
            <Label>Nama *</Label>
            <Input v-model="form.name" placeholder="Nama lapangan" required />
          </div>
          <div class="space-y-2">
            <Label>Deskripsi *</Label>
            <textarea
              v-model="form.description"
              class="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              rows="3"
              placeholder="Deskripsi lapangan"
              required
            />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label>Lokasi *</Label>
              <Input v-model="form.location" placeholder="Kota / Area" required />
            </div>
            <div class="space-y-2">
              <Label>Alamat *</Label>
              <Input v-model="form.address" placeholder="Alamat lengkap" required />
            </div>
          </div>
          <div class="grid grid-cols-3 gap-4">
            <div class="space-y-2">
              <Label>Harga/Jam *</Label>
              <Input v-model.number="form.price_per_hour" type="number" min="0" required />
            </div>
            <div class="space-y-2">
              <Label>Buka *</Label>
              <Input v-model="form.open_time" type="time" required />
            </div>
            <div class="space-y-2">
              <Label>Tutup *</Label>
              <Input v-model="form.close_time" type="time" required />
            </div>
          </div>
          <div class="space-y-2">
            <Label>Fasilitas</Label>
            <Input v-model="form.facilities" placeholder="Parkir, Toilet, Kantin (pisahkan koma)" />
          </div>
          <div v-if="editingField" class="flex items-center gap-2">
            <input id="is_active" v-model="form.is_active" type="checkbox" class="rounded border-input" />
            <Label for="is_active" class="cursor-pointer">Aktif</Label>
          </div>

          <div v-if="saveError" class="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3">
            <p class="text-sm text-destructive">{{ saveError }}</p>
          </div>

          <DialogFooter class="gap-2">
            <Button type="button" variant="outline" @click="showModal = false">Batal</Button>
            <Button type="submit" :disabled="saving" class="gap-2">
              <Loader2 v-if="saving" class="h-4 w-4 animate-spin" />
              {{ saving ? 'Menyimpan...' : 'Simpan' }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
