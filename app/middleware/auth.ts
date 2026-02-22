export default defineNuxtRouteMiddleware((to) => {
  const accessToken = useCookie('access_token')

  if (!accessToken.value) {
    return navigateTo(`/login?redirect=${to.fullPath}`)
  }
})
