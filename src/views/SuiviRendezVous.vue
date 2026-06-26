<template>
  <div class="min-h-screen bg-gray-100 flex items-center justify-center p-6">
    <div class="w-full max-w-lg bg-white rounded-2xl shadow p-8">
      <h2 class="text-2xl font-bold text-center text-[#02739A] mb-6">
        Suivi de votre rendez-vous
      </h2>

      <!-- Saisie de la référence -->
      <div class="flex gap-2 mb-4">
        <input
          v-model="reference"
          type="text"
          placeholder="Référence du rendez-vous"
          class="flex-1 border rounded-lg p-2 focus:ring-2 focus:ring-[#02739A] bg-gray-100"
          @keyup.enter="track"
        />
        <button
          @click="track"
          :disabled="loading"
          class="bg-[#02739A] text-white px-5 rounded-lg font-semibold hover:bg-[#025d7a] transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {{ loading ? "..." : "Suivre" }}
        </button>
      </div>

      <!-- Erreur -->
      <div
        v-if="errorMessage"
        class="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800"
      >
        {{ errorMessage }}
      </div>

      <!-- Résultat -->
      <div v-if="appointment" class="mt-2 border rounded-lg p-4 text-sm text-gray-800 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-gray-500">Référence</span>
          <span class="font-mono font-semibold">{{ appointment.reference }}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-gray-500">Statut</span>
          <span class="px-3 py-1 rounded-full text-xs font-semibold" :class="statusClass">
            {{ statusLabel }}
          </span>
        </div>
        <div v-if="appointment.purpose" class="flex items-center justify-between">
          <span class="text-gray-500">Motif</span>
          <span>{{ appointment.purpose }}</span>
        </div>
        <div v-if="appointment.scheduledAt" class="flex items-center justify-between">
          <span class="text-gray-500">Date prévue</span>
          <span>{{ formattedDate }}</span>
        </div>
        <div v-if="appointment.rejectionReason" class="flex items-center justify-between">
          <span class="text-gray-500">Motif du refus</span>
          <span class="text-red-600">{{ appointment.rejectionReason }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import { API_V1 } from "@/services/api";

interface TrackedAppointment {
  reference: string;
  status: string;
  purpose?: string;
  scheduledAt?: string;
  rejectionReason?: string | null;
}
interface TrackResponse {
  success: boolean;
  message: string;
  data?: TrackedAppointment;
}

const route = useRoute();

const reference = ref("");
const loading = ref(false);
const errorMessage = ref("");
const appointment = ref<TrackedAppointment | null>(null);

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  approved: "Approuvé",
  rejected: "Refusé",
  cancelled: "Annulé",
  checked_in: "Entré",
  checked_out: "Sorti",
};
const statusLabel = computed(() =>
  appointment.value ? STATUS_LABELS[appointment.value.status] ?? appointment.value.status : ""
);
const statusClass = computed(() => {
  switch (appointment.value?.status) {
    case "approved":
    case "checked_in":
    case "checked_out":
      return "bg-green-100 text-green-700";
    case "rejected":
    case "cancelled":
      return "bg-red-100 text-red-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
});
const formattedDate = computed(() =>
  appointment.value?.scheduledAt
    ? new Date(appointment.value.scheduledAt).toLocaleString("fr-FR")
    : ""
);

async function track() {
  const ref_ = reference.value.trim();
  if (!ref_) {
    errorMessage.value = "Veuillez saisir la référence de votre rendez-vous.";
    return;
  }
  loading.value = true;
  errorMessage.value = "";
  appointment.value = null;
  try {
    const res = await fetch(`${API_V1}/visitors/appointments/${encodeURIComponent(ref_)}`);
    let json: TrackResponse | null = null;
    try {
      json = (await res.json()) as TrackResponse;
    } catch {
      json = null;
    }
    if (res.ok && json?.success && json.data) {
      appointment.value = json.data;
    } else {
      errorMessage.value = json?.message || `Rendez-vous introuvable (code ${res.status}).`;
    }
  } catch {
    errorMessage.value = "Impossible de contacter le serveur. Vérifiez votre connexion réseau.";
  } finally {
    loading.value = false;
  }
}

// Pré-remplit et lance le suivi si une référence est passée dans l'URL.
onMounted(() => {
  const param = route.params.reference;
  const value = Array.isArray(param) ? param[0] : param;
  if (value) {
    reference.value = value;
    track();
  }
});
</script>
