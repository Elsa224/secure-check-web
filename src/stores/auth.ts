// Store d'authentification (Pinia). Source de vérité du token/role/profil.
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import http from '@/services/http'

export type UserRole =
  | 'super_admin'
  | 'company_admin'
  | 'manager'
  | 'employee'
  | 'security_agent'

export interface AuthProfile {
  id: string
  slug: string
  role: UserRole
  companyId: string | null
  email: string
  companyName: string | null
  companySlug: string | null
}

// Réponse simplifiée register/login (token + role à la racine, cf. docs/api.md).
interface AuthResponse {
  success: boolean
  message: string
  token: string
  role: UserRole
}

export interface RegisterPayload {
  companyName: string
  adminFirstName: string
  adminLastName: string
  email: string
  password: string
  phone?: string
}

// --- Persistance (sessionStorage) ---
// ⚠️ Migration cookies httpOnly : supprimer ces clés + les appels persist ;
// le navigateur portera alors le token et http.ts utilisera withCredentials.
const TOKEN_KEY = 'sc_token'
const ROLE_KEY = 'sc_role'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(sessionStorage.getItem(TOKEN_KEY))
  const role = ref<UserRole | null>(
    sessionStorage.getItem(ROLE_KEY) as UserRole | null
  )
  const profile = ref<AuthProfile | null>(null)

  const isAuthenticated = computed(() => !!token.value)

  function setSession(newToken: string, newRole: UserRole) {
    token.value = newToken
    role.value = newRole
    sessionStorage.setItem(TOKEN_KEY, newToken)
    sessionStorage.setItem(ROLE_KEY, newRole)
  }

  function clear() {
    token.value = null
    role.value = null
    profile.value = null
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(ROLE_KEY)
  }

  async function login(email: string, password: string) {
    const { data } = await http.post<AuthResponse>('/auth/login', {
      email,
      password,
    })
    setSession(data.token, data.role)
    return data
  }

  async function register(payload: RegisterPayload) {
    const { data } = await http.post<AuthResponse>('/auth/register', payload)
    setSession(data.token, data.role)
    return data
  }

  async function fetchMe() {
    const { data } = await http.get<{ data: AuthProfile }>('/auth/me')
    profile.value = data.data
    return profile.value
  }

  function logout() {
    clear()
  }

  return {
    token,
    role,
    profile,
    isAuthenticated,
    login,
    register,
    fetchMe,
    logout,
    clear,
  }
})
