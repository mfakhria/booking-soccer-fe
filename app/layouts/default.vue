<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LayoutGrid, CalendarDays, Shield, CreditCard, ClipboardList, LogOut, Menu, X, User, Sun, Moon } from 'lucide-vue-next'

const colorMode = useColorMode()

const { user, isLoggedIn, logout } = useAuth()
const route = useRoute()

const isAdmin = computed(() => user.value?.role === 'admin')

const mainNavItems = computed(() => [
  { label: 'Lapangan', to: '/', icon: LayoutGrid },
  { label: 'Booking Saya', to: '/bookings', icon: CalendarDays },
])

const adminNavItems = computed(() => [
  { label: 'Kelola Lapangan', to: '/admin/fields', icon: Shield },
  { label: 'Semua Booking', to: '/admin/bookings', icon: ClipboardList },
  { label: 'Pembayaran', to: '/admin/payments', icon: CreditCard },
])

function isActive(to: string) {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}

function getInitials(name?: string) {
  if (!name) return 'U'
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

const isMobileMenuOpen = ref(false)

watch(() => route.path, () => {
  isMobileMenuOpen.value = false
})
</script>

<template>
  <div class="min-h-screen bg-background">
    <!-- Navbar -->
    <nav class="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-lg">
      <div class="max-w-6xl mx-auto px-4 sm:px-6">
        <div class="flex items-center justify-between h-16">
          <!-- Logo -->
          <NuxtLink to="/" class="flex items-center gap-2.5 group">
            <div class="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
              <span class="text-primary-foreground font-bold text-sm">FS</span>
            </div>
            <span class="text-lg font-bold tracking-tight group-hover:text-primary transition-colors">
              Field Soccer
            </span>
          </NuxtLink>

          <!-- Desktop Nav -->
          <div v-if="isLoggedIn" class="hidden md:flex items-center gap-1">
            <NuxtLink
              v-for="item in mainNavItems"
              :key="item.to"
              :to="item.to"
              class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-all duration-200"
              :class="isActive(item.to)
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'"
            >
              <component :is="item.icon" class="h-4 w-4" />
              {{ item.label }}
            </NuxtLink>

            <template v-if="isAdmin">
              <Separator orientation="vertical" class="mx-2 h-6" />
              <NuxtLink
                v-for="item in adminNavItems"
                :key="item.to"
                :to="item.to"
                class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-all duration-200"
                :class="isActive(item.to)
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'"
              >
                <component :is="item.icon" class="h-4 w-4" />
                {{ item.label }}
              </NuxtLink>
            </template>
          </div>

          <!-- Right side -->
          <div class="flex items-center gap-2">
            <!-- Theme toggle -->
            <Button
              variant="ghost"
              size="icon"
              @click="colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'"
              class="rounded-full"
            >
              <Sun v-if="colorMode.value === 'dark'" class="h-5 w-5" />
              <Moon v-else class="h-5 w-5" />
            </Button>
            <!-- Desktop user dropdown -->
            <DropdownMenu v-if="isLoggedIn">
              <DropdownMenuTrigger as-child>
                <Button variant="ghost" class="hidden md:flex items-center gap-2 rounded-full pl-2 pr-3">
                  <Avatar class="h-7 w-7">
                    <AvatarFallback class="text-xs bg-primary/10 text-primary font-semibold">
                      {{ getInitials(user?.full_name) }}
                    </AvatarFallback>
                  </Avatar>
                  <span class="text-sm font-medium">{{ user?.full_name }}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-52">
                <DropdownMenuLabel class="font-normal">
                  <div class="flex flex-col gap-1">
                    <p class="text-sm font-medium">{{ user?.full_name }}</p>
                    <p class="text-xs text-muted-foreground">{{ user?.email }}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem @click="logout" class="text-destructive focus:text-destructive">
                  <LogOut class="mr-2 h-4 w-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <!-- Mobile hamburger -->
            <Button
              v-if="isLoggedIn"
              variant="ghost"
              size="icon"
              class="md:hidden"
              @click="isMobileMenuOpen = !isMobileMenuOpen"
            >
              <X v-if="isMobileMenuOpen" class="h-5 w-5" />
              <Menu v-else class="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      <!-- Mobile Nav -->
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-2"
      >
        <div v-if="isLoggedIn && isMobileMenuOpen" class="md:hidden border-t bg-background">
          <div class="max-w-6xl mx-auto px-4 py-3 space-y-1">
            <!-- User info -->
            <div class="flex items-center gap-3 px-3 py-2 mb-2">
              <Avatar class="h-9 w-9">
                <AvatarFallback class="text-xs bg-primary/10 text-primary font-semibold">
                  {{ getInitials(user?.full_name) }}
                </AvatarFallback>
              </Avatar>
              <div>
                <p class="text-sm font-medium">{{ user?.full_name }}</p>
                <p class="text-xs text-muted-foreground">{{ user?.email }}</p>
              </div>
            </div>

            <Separator class="my-2" />

            <NuxtLink
              v-for="item in mainNavItems"
              :key="item.to"
              :to="item.to"
              class="flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors"
              :class="isActive(item.to)
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'"
            >
              <component :is="item.icon" class="h-4 w-4" />
              {{ item.label }}
            </NuxtLink>

            <template v-if="isAdmin">
              <Separator class="my-2" />
              <p class="px-3 py-1 text-xs font-medium text-muted-foreground uppercase tracking-wider">Admin</p>
              <NuxtLink
                v-for="item in adminNavItems"
                :key="item.to"
                :to="item.to"
                class="flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors"
                :class="isActive(item.to)
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'"
              >
                <component :is="item.icon" class="h-4 w-4" />
                {{ item.label }}
              </NuxtLink>
            </template>

            <Separator class="my-2" />

            <button
              @click="logout"
              class="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-destructive rounded-lg hover:bg-destructive/10 transition-colors"
            >
              <LogOut class="h-4 w-4" />
              Keluar
            </button>
          </div>
        </div>
      </Transition>
    </nav>

    <!-- Page Content -->
    <main class="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <slot />
    </main>

    <!-- Footer -->
    <footer class="border-t mt-auto">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div class="flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>&copy; {{ new Date().getFullYear() }} Field Soccer. All rights reserved.</p>
          <p>Booking lapangan futsal jadi lebih mudah</p>
        </div>
      </div>
    </footer>
  </div>
</template>
