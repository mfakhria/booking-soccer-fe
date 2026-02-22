export default defineNuxtPlugin(async () => {
  const { fetchProfile, isLoggedIn } = useAuth()

  if (isLoggedIn.value) {
    await fetchProfile().catch(() => {})
  }
})
