interface User {
  id: string
  full_name: string
  email: string
  phone: string
  role: string
}

interface LoginPayload {
  email: string
  password: string
}

interface RegisterPayload {
  full_name: string
  email: string
  password: string
  phone: string
}

interface AuthResponse {
  data: {
    access_token: string
    refresh_token: string
    user: User
  }
}

export function useAuth() {
  const { apiFetch } = useApi()
  const user = useState<User | null>('auth.user', () => null)

  const accessToken = useCookie('access_token', {
    maxAge: 60 * 15, // 15 minutes
    sameSite: 'lax',
  })

  const refreshToken = useCookie('refresh_token', {
    maxAge: 60 * 60 * 24 * 7, // 7 days
    sameSite: 'lax',
  })

  const isLoggedIn = computed(() => !!accessToken.value)

  async function login(payload: LoginPayload) {
    const res = await apiFetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    accessToken.value = res.data.access_token
    refreshToken.value = res.data.refresh_token
    user.value = res.data.user
    return res
  }

  async function register(payload: RegisterPayload) {
    const res = await apiFetch<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    accessToken.value = res.data.access_token
    refreshToken.value = res.data.refresh_token
    user.value = res.data.user
    return res
  }

  async function logout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' })
    } catch (_) {}
    accessToken.value = null
    refreshToken.value = null
    user.value = null
    await navigateTo('/login')
  }

  async function fetchProfile() {
    if (!accessToken.value) return
    const res = await apiFetch<{ data: User }>('/api/auth/me')
    user.value = res.data
  }

  return {
    user: readonly(user),
    isLoggedIn,
    login,
    register,
    logout,
    fetchProfile,
  }
}
