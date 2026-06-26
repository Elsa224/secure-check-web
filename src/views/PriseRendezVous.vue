<template>
  <div class="min-h-screen bg-gray-100 flex items-center justify-center p-6">
    <div class=" w-full max-w-4xl p-8">
      <h2 class="text-3xl font-bold text-center text-[#02739A] mb-8">
        Formulaire de Demande de Rendez-vous
      </h2>

      <!-- Pane de succès -->
      <div v-if="successMessage"
        class="mb-6 rounded-lg border border-green-300 bg-green-50 p-4 text-green-800">
        <p class="font-semibold">{{ successMessage }}</p>
        <p v-if="successReference" class="mt-1 text-sm">
          Référence de votre rendez-vous :
          <span class="font-mono font-semibold">{{ successReference }}</span>
        </p>
      </div>

      <!-- Bannière d'erreur -->
      <div v-if="errorMessage"
        class="mb-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
        <p class="font-semibold">{{ errorMessage }}</p>
        <ul v-if="errorDetails.length" class="mt-1 list-disc list-inside text-sm">
          <li v-for="(d, i) in errorDetails" :key="i">{{ d }}</li>
        </ul>
      </div>

      <form @submit.prevent="submitForm" class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Pièce d'identité -->
        <div>
          <label class="block text-gray-700 font-medium mb-2 ">Type de pièce d'identité</label>
          <select v-model="form.idType" class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200">
            <option value="">Sélectionner...</option>
            <option value="CNI">Carte Nationale d’Identité</option>
            <option value="Passeport">Passeport</option>
            <option value="Permis">Permis de conduire</option>
          </select>
        </div>

        <!-- Numéro de pièce -->
        <div>
          <label class="block text-gray-700 font-medium mb-2 ">Numéro de la pièce</label>
          <input v-model="form.idNumber" type="text" placeholder="Ex : C1234567"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Prénoms -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Prénoms</label>
          <input v-model="form.firstName" type="text" placeholder="Entrez vos prénoms"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200"/>
        </div>

        <!-- Nom -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Nom</label>
          <input v-model="form.lastName" type="text" placeholder="Entrez votre nom"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Adresse -->
        <div class="md:col-span-2">
          <label class="block text-gray-700 font-medium mb-2">Adresse</label>
          <input v-model="form.address" type="text" placeholder="Ex : Cocody, Riviera 2"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Ville -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Ville</label>
          <input v-model="form.city" type="text" placeholder="Entrez votre ville"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Pays -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Pays</label>
          <div class="relative">
            <select v-model="form.country" class="w-full border rounded-lg p-2 appearance-none focus:ring-2 focus:ring-[#02739A] bg-gray-200">
              <option value="">Sélectionner un pays</option>
              <option v-for="c in countries" :key="c" :value="c">{{ c }}</option>
            </select>
            <span class="absolute right-3 top-3 text-gray-400">
              ▼
            </span>
          </div>
        </div>

        <!-- Région / État -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Région / État</label>
          <input v-model="form.state" type="text" placeholder="Ex : Abidjan"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Code postal -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Code postal</label>
          <input v-model="form.postalCode" type="text" placeholder="Ex : 00225"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Employeur -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Employeur</label>
          <input v-model="form.employer" type="text" placeholder="Nom de l'entreprise"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Nom de l'hôte -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Nom de l'hôte</label>
          <!-- Liste des hôtes si disponible, sinon saisie libre -->
          <div v-if="hosts.length" class="relative">
            <select v-model="hostSlug" class="w-full border rounded-lg p-2 appearance-none focus:ring-2 focus:ring-[#02739A] bg-gray-200">
              <option value="">Sélectionner un hôte</option>
              <option v-for="h in hosts" :key="h.slug" :value="h.slug">
                {{ h.firstName }} {{ h.lastName }} — {{ h.role }}
              </option>
            </select>
            <span class="absolute right-3 top-3 text-gray-400">▼</span>
          </div>
          <input v-else v-model="form.hostName" type="text" placeholder="Ex : Mme Kouassi"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Raison de la visite -->
        <div class="md:col-span-2">
          <label class="block text-gray-700 font-medium mb-2">Raison de la visite / Objet</label>
          <textarea v-model="form.reason" rows="3" placeholder="Décrivez brièvement la raison"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200"></textarea>
        </div>

        <!-- Date -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Sélectionner une date</label>
          <input v-model="form.date" type="date" class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Heure -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Sélectionner une heure</label>
          <input v-model="form.time" type="time" class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Email -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Email</label>
          <input v-model="form.email" type="email" placeholder="exemple@email.com"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Contact -->
        <div>
          <label class="block text-gray-700 font-medium mb-2">Contact</label>
          <input v-model="form.phone" type="text" placeholder="+225 0700000001"
            class="w-full border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-200" />
        </div>

        <!-- Bouton -->
        <div class="md:col-span-2 flex justify-center mt-4">
          <button type="submit" :disabled="loading"
            class="bg-[#02739A] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#025d7a] transition-all disabled:opacity-60 disabled:cursor-not-allowed">
            {{ loading ? 'Envoi...' : 'Envoyer la demande' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { API_V1 } from '@/services/api'

interface Host {
  slug: string
  firstName: string
  lastName: string
  role: string
}

interface AppointmentResponse {
  success: boolean
  message: string
  data?: { reference?: string; hosts?: Host[] }
  details?: string[]
}

const countries = [
  'Côte d’Ivoire', 'France', 'Sénégal', 'Ghana', 'Nigeria',
  'Maroc', 'Tunisie', 'Afrique du Sud', 'Canada', 'États-Unis'
]

const form = ref({
  idType: '',
  idNumber: '',
  firstName: '',
  lastName: '',
  address: '',
  city: '',
  country: '',
  state: '',
  postalCode: '',
  employer: '',
  hostName: '',
  reason: '',
  date: '',
  time: '',
  email: '',
  phone: ''
})

const route = useRoute()

// Résolution du slug entreprise : URL en priorité, sinon variable d'env de démo.
const companySlug = computed(() => {
  const fromRoute = route.params.companySlug
  const slug = Array.isArray(fromRoute) ? fromRoute[0] : fromRoute
  return (slug ?? import.meta.env.VITE_DEMO_COMPANY_SLUG ?? '').toString().trim()
})

const loading = ref(false)
const errorMessage = ref('')
const errorDetails = ref<string[]>([])
const successMessage = ref('')
const successReference = ref('')

// Hôtes (optionnel) — fallback silencieux sur la saisie libre si indisponible.
const hosts = ref<Host[]>([])
const hostSlug = ref('')

onMounted(async () => {
  if (!companySlug.value) return
  try {
    const res = await fetch(
      `${API_V1}/visitors/companies/${encodeURIComponent(companySlug.value)}/hosts`
    )
    if (!res.ok) return
    const json = (await res.json()) as AppointmentResponse
    if (json.success && json.data?.hosts) {
      hosts.value = json.data.hosts
    }
  } catch {
    // Silencieux : on garde le champ de saisie libre.
  }
})

function resetForm() {
  form.value = {
    idType: '',
    idNumber: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    country: '',
    state: '',
    postalCode: '',
    employer: '',
    hostName: '',
    reason: '',
    date: '',
    time: '',
    email: '',
    phone: ''
  }
  hostSlug.value = ''
}

async function submitForm() {
  errorMessage.value = ''
  errorDetails.value = []
  successMessage.value = ''
  successReference.value = ''

  if (!companySlug.value) {
    errorMessage.value = 'Entreprise non spécifiée'
    return
  }

  const f = form.value
  if (!f.firstName || !f.lastName || !f.email || !f.phone || !f.date || !f.time) {
    errorMessage.value =
      'Veuillez remplir tous les champs obligatoires : prénoms, nom, email, contact, date et heure.'
    return
  }

  // Bloque les dates passées (l'API rejette aussi avec un 400).
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const chosen = new Date(`${f.date}T00:00:00`)
  if (chosen < today) {
    errorMessage.value = 'La date sélectionnée est dans le passé.'
    return
  }

  const body: Record<string, string> = {
    firstName: f.firstName,
    lastName: f.lastName,
    email: f.email,
    phone: f.phone,
    date: f.date,
    time: f.time
  }
  if (f.reason) body.purpose = f.reason
  if (f.idNumber) body.idNumber = f.idNumber
  if (hostSlug.value) body.hostSlug = hostSlug.value
  else if (f.hostName) body.host = f.hostName

  loading.value = true
  try {
    const res = await fetch(
      `${API_V1}/visitors/companies/${encodeURIComponent(companySlug.value)}/appointments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }
    )

    let json: AppointmentResponse | null = null
    try {
      json = (await res.json()) as AppointmentResponse
    } catch {
      json = null
    }

    if (res.ok && json?.success) {
      successMessage.value = json.message || 'Demande de rendez-vous envoyée avec succès.'
      successReference.value = json.data?.reference ?? ''
      resetForm()
    } else {
      errorMessage.value = json?.message || `Une erreur est survenue (code ${res.status}).`
      errorDetails.value = json?.details ?? []
    }
  } catch {
    errorMessage.value =
      'Impossible de contacter le serveur. Vérifiez votre connexion réseau.'
  } finally {
    loading.value = false
  }
}
</script>
