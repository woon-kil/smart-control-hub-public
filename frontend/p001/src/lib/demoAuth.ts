/** Portfolio demo login (sessionStorage). Not baked into the production bundle values. */
export const DEMO_BASIC_STORAGE_KEY = 'sch_p005_demo_basic'
export const DEMO_COOKIE_NAME = 'sch_p005_basic'
export const DEMO_LOGIN_PATH = '/login.html'

export function readDemoBasicToken(): string | null {
  try {
    const v = sessionStorage.getItem(DEMO_BASIC_STORAGE_KEY)
    return v && v.trim() ? v.trim() : null
  } catch {
    return null
  }
}

export function hasDemoAuth(): boolean {
  if (readDemoBasicToken()) {
    return true
  }
  try {
    return new RegExp(`(?:^|; )${DEMO_COOKIE_NAME}=([^;]+)`).test(document.cookie)
  } catch {
    return false
  }
}

/** Clear demo session and return to the portfolio login page. */
export function logoutDemo(): void {
  try {
    sessionStorage.removeItem(DEMO_BASIC_STORAGE_KEY)
  } catch {
    /* ignore */
  }
  try {
    document.cookie = `${DEMO_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Strict; Secure`
  } catch {
    /* ignore */
  }
  window.location.replace(DEMO_LOGIN_PATH)
}
