<script setup lang="ts">
const { user, isLoggedIn, logout } = useAuth()
const route = useRoute()

const isAdmin = computed(() => user.value?.role === 'admin')

const navItems = computed(() => {
  const items = [
    { label: 'Lapangan', to: '/', icon: '⚽' },
    { label: 'Booking Saya', to: '/bookings', icon: '📋' },
  ]
  if (isAdmin.value) {
    items.push(
      { label: 'Admin Fields', to: '/admin/fields', icon: '🏟️' },
      { label: 'Admin Bookings', to: '/admin/bookings', icon: '📊' },
      { label: 'Admin Payments', to: '/admin/payments', icon: '💰' },
    )
  }
  return items
})

const isMobileMenuOpen = ref(false)
</script>

<template>
  <div class="min-h-screen bg-background">
    <!-- Navbar -->
    <nav class="sticky top-0 z-50 bg-card border-b shadow-sm">
      <div class="max-w-6xl mx-auto px-4 sm:px-6">
        <div class="flex items-center justify-between h-14">
          <!-- Logo -->
          <NuxtLink to="/" class="text-lg font-bold flex items-center gap-2">
            ⚽ Field Soccer
          </NuxtLink>

          <!-- Desktop Nav -->
          <div v-if="isLoggedIn" class="hidden md:flex items-center gap-1">
            <NuxtLink
              v-for="item in navItems"
              :key="item.to"
              :to="item.to"
              class="px-3 py-2 text-sm rounded-md transition-colors"
              :class="route.path === item.to || (item.to !== '/' && route.path.startsWith(item.to))
                ? 'bg-primary/10 text-primary font-medium'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent'"
            >
              {{ item.icon }} {{ item.label }}
            </NuxtLink>
          </div>

          <!-- User Menu -->
          <div v-if="isLoggedIn" class="flex items-center gap-3">
            <span class="hidden sm:block text-sm text-muted-foreground">
              {{ user?.full_name }}
            </span>
            <button
              @click="logout"
              class="px-3 py-1.5 text-sm border rounded-md hover:bg-accent transition-colors"
            >
              Logout
            </button>

            <!-- Mobile Hamburger -->
            <button
              class="md:hidden p-1"
              @click="isMobileMenuOpen = !isMobileMenuOpen"
            >
              <span class="text-xl">{{ isMobileMenuOpen ? '✕' : '☰' }}</span>
            </button>
          </div>
        </div>

        <!-- Mobile Nav -->
        <div v-if="isLoggedIn && isMobileMenuOpen" class="md:hidden pb-3 space-y-1">
          <NuxtLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="block px-3 py-2 text-sm rounded-md transition-colors"
            :class="route.path === item.to
              ? 'bg-primary/10 text-primary font-medium'
              : 'text-muted-foreground hover:bg-accent'"
            @click="isMobileMenuOpen = false"
          >
            {{ item.icon }} {{ item.label }}
          </NuxtLink>
        </div>
      </div>
    </nav>

    <!-- Page Content -->
    <main class="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <slot />
    </main>
  </div>
</template>
