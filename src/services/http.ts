// Client HTTP authentifié (axios) — couche partagée par tout le dashboard.
// Les endpoints publics (ex. PriseRendezVous.vue) restent volontairement sur
// fetch ; cette instance cible les routes nécessitant un Bearer token.
import axios, { AxiosError } from 'axios'
import { API_V1 } from './api'
import { useAuthStore } from '@/stores/auth'

// Erreur normalisée, directement affichable côté UI (message + détails).
export interface ApiError {
  message: string
  details?: string[]
  status?: number
}

const http = axios.create({
  baseURL: API_V1,
  headers: { 'Content-Type': 'application/json' },
})

// Injection du token. ⚠️ Migration cookies httpOnly : remplacer ce bloc par
// `config.withCredentials = true` et supprimer l'en-tête Authorization.
http.interceptors.request.use((config) => {
  const auth = useAuthStore()
  if (auth.token) {
    config.headers.Authorization = `Bearer ${auth.token}`
  }
  return config
})

// Normalisation des erreurs + déconnexion auto sur 401.
http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; details?: string[] }>) => {
    if (error.response) {
      const { status, data } = error.response
      if (status === 401) {
        useAuthStore().clear()
      }
      const apiError: ApiError = {
        message: data?.message ?? `Une erreur est survenue (code ${status}).`,
        details: data?.details,
        status,
      }
      return Promise.reject(apiError)
    }
    return Promise.reject({
      message: 'Impossible de contacter le serveur. Vérifiez votre connexion réseau.',
    } as ApiError)
  }
)

export default http
