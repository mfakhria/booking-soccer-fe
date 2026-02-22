<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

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
  form.open_time = f.open_time
  form.close_time = f.close_time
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
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">Kelola Lapangan</h1>
      <Button @click="openCreate">+ Tambah Lapangan</Button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12 text-muted-foreground">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
      Memuat lapangan...
    </div>

    <!-- Error -->
    <Card v-else-if="error" class="border-destructive">
      <CardContent class="pt-6 text-center text-destructive">{{ error }}</CardContent>
    </Card>

    <!-- Empty -->
    <Card v-else-if="fields.length === 0">
      <CardContent class="pt-6 text-center text-muted-foreground">
        Belum ada lapangan. Tambahkan yang pertama!
      </CardContent>
    </Card>

    <!-- Table -->
    <div v-else class="overflow-x-auto rounded-md border">
      <table class="w-full text-sm">
        <thead class="bg-muted text-muted-foreground">
          <tr>
            <th class="text-left px-4 py-3 font-medium">Nama</th>
            <th class="text-left px-4 py-3 font-medium">Lokasi</th>
            <th class="text-left px-4 py-3 font-medium">Harga/Jam</th>
            <th class="text-left px-4 py-3 font-medium">Jam Buka</th>
            <th class="text-left px-4 py-3 font-medium">Status</th>
            <th class="text-right px-4 py-3 font-medium">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in fields" :key="f.id" class="border-t">
            <td class="px-4 py-3 font-medium">{{ f.name }}</td>
            <td class="px-4 py-3 text-muted-foreground">{{ f.location }}</td>
            <td class="px-4 py-3">{{ formatPrice(f.price_per_hour) }}</td>
            <td class="px-4 py-3">{{ f.open_time }} - {{ f.close_time }}</td>
            <td class="px-4 py-3">
              <Badge :variant="f.is_active ? 'default' : 'secondary'">
                {{ f.is_active ? 'Aktif' : 'Nonaktif' }}
              </Badge>
            </td>
            <td class="px-4 py-3 text-right">
              <div class="flex justify-end gap-2">
                <Button size="sm" variant="outline" @click="openEdit(f)">Edit</Button>
                <Button
                  size="sm"
                  variant="destructive"
                  :disabled="deleting === f.id"
                  @click="deleteField(f.id)"
                >
                  {{ deleting === f.id ? '...' : 'Hapus' }}
                </Button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal Overlay -->
    <Teleport to="body">
      <div
        v-if="showModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        @click.self="showModal = false"
      >
        <Card class="w-full max-w-lg max-h-[90vh] overflow-y-auto">
          <CardHeader>
            <CardTitle>{{ editingField ? 'Edit Lapangan' : 'Tambah Lapangan' }}</CardTitle>
          </CardHeader>
          <CardContent>
            <form class="space-y-4" @submit.prevent="saveField">
              <div class="space-y-2">
                <label class="text-sm font-medium">Nama *</label>
                <Input v-model="form.name" placeholder="Nama lapangan" required />
              </div>
              <div class="space-y-2">
                <label class="text-sm font-medium">Deskripsi *</label>
                <textarea
                  v-model="form.description"
                  class="w-full px-3 py-2 border rounded-md text-sm bg-background resize-none"
                  rows="3"
                  placeholder="Deskripsi lapangan"
                  required
                />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                  <label class="text-sm font-medium">Lokasi *</label>
                  <Input v-model="form.location" placeholder="Kota / Area" required />
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium">Alamat *</label>
                  <Input v-model="form.address" placeholder="Alamat lengkap" required />
                </div>
              </div>
              <div class="grid grid-cols-3 gap-4">
                <div class="space-y-2">
                  <label class="text-sm font-medium">Harga/Jam *</label>
                  <Input v-model.number="form.price_per_hour" type="number" min="0" required />
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium">Buka *</label>
                  <Input v-model="form.open_time" type="time" required />
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium">Tutup *</label>
                  <Input v-model="form.close_time" type="time" required />
                </div>
              </div>
              <div class="space-y-2">
                <label class="text-sm font-medium">Fasilitas</label>
                <Input v-model="form.facilities" placeholder="Parkir, Toilet, Kantin (pisahkan koma)" />
              </div>
              <div v-if="editingField" class="flex items-center gap-2">
                <input id="is_active" v-model="form.is_active" type="checkbox" class="rounded" />
                <label for="is_active" class="text-sm">Aktif</label>
              </div>

              <p v-if="saveError" class="text-sm text-destructive">{{ saveError }}</p>

              <div class="flex justify-end gap-2">
                <Button type="button" variant="outline" @click="showModal = false">Batal</Button>
                <Button type="submit" :disabled="saving">
                  {{ saving ? 'Menyimpan...' : 'Simpan' }}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </Teleport>
  </div>
</template>
