<template>
  <div class="min-h-screen bg-gray-50 p-6 overflow-hidden">
    <!-- overflow-hidden ici -->
    <div class="max-w-4xl mx-auto">
      <!-- En-tête -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-1">Liste des Demandes</h1>

        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <!-- Barre de recherche -->
          <div class="relative w-full md:w-1/3 mt-5">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search"
              class="w-full border border-gray-300 rounded-lg px-10 py-2 focus:outline-none focus:ring-2 focus:ring-[#02739A]"
            />
            <i class="bx bx-search absolute left-3 top-2.5 text-gray-400 text-lg"></i>
          </div>
        </div>
      </div>

      <!-- États de chargement / erreur / vide -->
      <div v-if="loading" class="text-gray-500 py-4">Chargement des demandes...</div>
      <div
        v-else-if="errorMessage"
        class="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800"
      >
        {{ errorMessage }}
      </div>
      <div v-else-if="!filteredRequests.length" class="text-gray-500 py-4">
        Aucune demande à afficher.
      </div>

      <!-- Tableau des demandes -->
      <div v-else class="bg-white rounded-lg shadow overflow-hidden">
        <div class="overflow-x-auto">
          <!-- Scrollbar horizontale uniquement ici -->
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-[#0297B8] text-white">
              <tr>
                <th
                  class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Visitor Email
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Contact
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Image
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Host
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Reason
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Status
                </th>
                <th
                  class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Date de création
                </th>
                <th
                  class="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Actions
                </th>
                <th
                  class="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider whitespace-nowrap"
                >
                  Supprimer
                </th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr
                v-for="(request, index) in filteredRequests"
                :key="request.id"
                :class="index % 2 === 0 ? 'bg-white' : 'bg-gray-50'"
                class="hover:bg-gray-100"
              >
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ request.email }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ request.contact }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <img :src="request.image" class="h-10 w-10 rounded-full object-cover" />
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ request.host }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ request.reason }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span
                    :class="{
                      'text-green-600 font-semibold': request.status === 'Approved',
                      'text-yellow-600 font-semibold': request.status === 'Pending',
                      'text-red-600 font-semibold': request.status === 'Rejected',
                    }"
                  >
                    {{ request.status }}
                  </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ request.createdAt }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <div class="flex justify-center">
                    <button
                      @click="openConfirmation(request)"
                      class="text-[#02739A] hover:text-[#025d7a] transition-colors p-1 rounded"
                      title="Voir détails"
                    >
                      <i class="bx bx-show text-xl"></i>
                    </button>
                  </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <div class="flex justify-center">
                    <button
                      @click="removeRequest(request.id)"
                      class="text-red-600 hover:text-red-800 transition-colors p-1 rounded"
                      title="Supprimer"
                    >
                      <i class="bx bx-trash text-lg"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Page de confirmation (approuver / refuser) -->
    <div
      v-if="isConfirming"
      class="fixed inset-0 flex flex-col items-center justify-center bg-gray-50 text-center z-50 p-6"
    >
      <h2 class="text-2xl font-semibold text-[#02739A] mb-2">
        Traiter la demande
      </h2>
      <p v-if="selectedRequest" class="text-gray-600 mb-6">
        {{ selectedRequest.email }} — {{ selectedRequest.reason }}
      </p>

      <!-- Motif de refus (requis pour refuser) -->
      <textarea
        v-model="rejectReason"
        rows="2"
        placeholder="Motif (requis en cas de refus)"
        class="w-full max-w-md border rounded-lg p-2 mb-3 focus:ring-2 focus:ring-[#02739A] bg-white"
      ></textarea>

      <!-- Erreur d'action -->
      <p v-if="actionError" class="text-red-600 text-sm mb-3">{{ actionError }}</p>

      <div class="flex flex-wrap justify-center gap-4">
        <button
          @click="approveRequest"
          :disabled="actionLoading"
          class="bg-[#02739A] text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-[#025d7a] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {{ actionLoading ? "..." : "Valider" }}
        </button>
        <button
          @click="rejectRequest"
          :disabled="actionLoading"
          class="bg-red-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          Refuser
        </button>
        <button
          @click="cancelConfirmation"
          :disabled="actionLoading"
          class="bg-gray-400 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-gray-500 transition-colors disabled:opacity-60"
        >
          Annuler
        </button>
      </div>
    </div>

    <!-- Affichage de la carte stylée -->
    <div
      v-if="showQrCard"
      class="fixed inset-0 flex flex-col items-center min-h-screen bg-white z-50 overflow-y-auto pt-1"
    >
      <!-- Bouton Retour en haut -->
      <div class="self-start ml-6 mb-4">
        <button
          @click="showQrCard = false"
          class="flex items-center text-[#02739A] font-semibold hover:text-[#025d7a] transition-colors"
        >
          <i class="bx bx-arrow-back text-xl mr-2"></i> Retour
        </button>
      </div>

      <!-- Carte principale -->
      <div class="relative bg-[#0297B8] text-white w-96 rounded-3xl shadow-lg overflow-hidden pt-2">
        <!-- Logo -->
        <div class="flex justify-center">
          <div
            class="w-28 h-28 bg-white rounded-full flex items-center justify-center shadow-md border-4 border-[#0297B8] -mt-14"
          >
            <img :src="logo" alt="Logo" class="w-20 h-20 object-contain mt-6" />
          </div>
        </div>

        <!-- Corps -->
        <div class="relative mt-1 px-6">
          <!-- Découpes -->
          <div
            class="absolute top-1/2 left-0 transform -translate-y-1/2 bg-white rounded-r-full w-6 h-6"
          ></div>
          <div
            class="absolute top-1/2 right-0 transform -translate-y-1/2 bg-white rounded-l-full w-6 h-6"
          ></div>

          <!-- QR Code -->
          <div class="flex justify-center mb-4">
            <div class="bg-white p-4 rounded-xl">
              <img :src="qrCodeUrl" alt="QR Code" class="w-40 h-40" />
            </div>
          </div>

          <!-- Ticket entre QR et ligne pointillée -->
          <div class="flex justify-center mb-1">
            <div class="text-white font-medium">Ticket #{{ selectedRequest?.id }}</div>
          </div>

          <!-- Ligne pointillée -->
          <div class="border-t-2 border-dashed border-white w-3/4 mx-auto mb-3"></div>

          <!-- Informations -->
          <div class="grid grid-cols-2 gap-3 mb-6 text-sm">
            <div class="flex items-start space-x-2">
              <i class="bx bx-calendar text-xl"></i>
              <div>
                <h3 class="font-bold">Event</h3>
                <p>{{ selectedRequest?.reason }}</p>
                <p class="text-xs">By {{ selectedRequest?.host }}</p>
              </div>
            </div>

            <div class="flex items-start space-x-2">
              <i class="bx bx-envelope text-xl"></i>
              <div>
                <h3 class="font-bold">Email</h3>
                <p class="text-xs">{{ selectedRequest?.email }}</p>
              </div>
            </div>

            <div class="flex items-start space-x-2">
              <i class="bx bx-phone text-xl"></i>
              <div>
                <h3 class="font-bold">Contact</h3>
                <p class="text-xs">{{ selectedRequest?.contact }}</p>
              </div>
            </div>

            <div class="flex items-start space-x-2">
              <i class="bx bx-time text-xl"></i>
              <div>
                <h3 class="font-bold">Date</h3>
                <p>{{ selectedRequest?.createdAt }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Boutons bas -->
      <div class="flex justify-center gap-4 mt-2 mb-8">
        <button
          class="bg-[#0297B8] text-black px-6 py-3 rounded-lg flex items-center gap-2 shadow hover:bg-white transition-colors"
        >
          <i class="bx bx-share-alt"></i> Partager
        </button>
        <button
          class="bg-[#0297B8] text-black px-6 py-3 rounded-lg flex items-center gap-2 shadow hover:bg-white transition-colors"
        >
          <i class="bx bx-download"></i> Capturer
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import logo from "@/assets/images/logo.png";
import http from "@/services/http";
import type { ApiError } from "@/services/http";

// --- Types API (rendez-vous, vue staff) ---
interface Visitor {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  idNumber?: string;
  idCardFront?: string;
}
interface Appointment {
  reference: string;
  status: string;
  purpose?: string;
  scheduledAt?: string;
  host?: string | null;
  visitor: Visitor;
}
// Ligne d'affichage (mappée depuis Appointment).
interface Row {
  id: string;
  email: string;
  contact: string;
  image: string;
  host: string;
  reason: string;
  status: string;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  checked_in: "Checked-in",
  checked_out: "Checked-out",
};
const statusLabel = (s: string) => STATUS_LABELS[s] ?? s;

function avatarFor(a: Appointment): string {
  if (a.visitor?.idCardFront) return a.visitor.idCardFront;
  const name =
    `${a.visitor?.firstName ?? ""} ${a.visitor?.lastName ?? ""}`.trim() ||
    a.visitor?.email ||
    "Visiteur";
  return `https://ui-avatars.com/api/?background=0297B8&color=fff&name=${encodeURIComponent(name)}`;
}

const searchQuery = ref("");
const appointments = ref<Appointment[]>([]);
const loading = ref(false);
const errorMessage = ref("");

// Récupère les rendez-vous de l'entreprise (route authentifiée).
async function loadAppointments() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const { data } = await http.get<{ data: Appointment[] }>("/appointments");
    appointments.value = data.data ?? [];
  } catch (err) {
    errorMessage.value = (err as ApiError).message;
  } finally {
    loading.value = false;
  }
}
onMounted(loadAppointments);

const rows = computed<Row[]>(() =>
  appointments.value.map((a) => ({
    id: a.reference,
    email: a.visitor?.email ?? "—",
    contact: a.visitor?.phone ?? "—",
    image: avatarFor(a),
    host: a.host ?? "—",
    reason: a.purpose ?? "—",
    status: statusLabel(a.status),
    createdAt: a.scheduledAt
      ? new Date(a.scheduledAt).toLocaleString("fr-FR")
      : "—",
  }))
);

const filteredRequests = computed<Row[]>(() => {
  if (!searchQuery.value) return rows.value;
  const q = searchQuery.value.toLowerCase();
  return rows.value.filter(
    (r) =>
      r.email.toLowerCase().includes(q) ||
      r.contact.toLowerCase().includes(q) ||
      r.host.toLowerCase().includes(q) ||
      r.reason.toLowerCase().includes(q)
  );
});

const selectedRequest = ref<Row | null>(null);
const isConfirming = ref(false);
const showQrCard = ref(false);
const qrCodeUrl = ref("");
const actionLoading = ref(false);
const actionError = ref("");
const rejectReason = ref("");

function openConfirmation(request: Row) {
  selectedRequest.value = request;
  actionError.value = "";
  rejectReason.value = "";
  isConfirming.value = true;
}

function cancelConfirmation() {
  selectedRequest.value = null;
  isConfirming.value = false;
  actionError.value = "";
}

// Suppression locale uniquement (pas d'endpoint DELETE côté API).
function removeRequest(id: string) {
  appointments.value = appointments.value.filter((a) => a.reference !== id);
  if (selectedRequest.value && selectedRequest.value.id === id) {
    selectedRequest.value = null;
    isConfirming.value = false;
    showQrCard.value = false;
  }
}

// Approuve le rendez-vous : l'API renvoie le QR code en data URL.
async function approveRequest() {
  if (!selectedRequest.value) return;
  actionLoading.value = true;
  actionError.value = "";
  try {
    const { data } = await http.patch<{ data: { qr: string } }>(
      `/appointments/${selectedRequest.value.id}/approve`
    );
    qrCodeUrl.value = data.data.qr;
    isConfirming.value = false;
    showQrCard.value = true;
    await loadAppointments();
  } catch (err) {
    actionError.value = (err as ApiError).message;
  } finally {
    actionLoading.value = false;
  }
}

// Refuse le rendez-vous avec un motif obligatoire.
async function rejectRequest() {
  if (!selectedRequest.value) return;
  if (!rejectReason.value.trim()) {
    actionError.value = "Veuillez indiquer un motif de refus.";
    return;
  }
  actionLoading.value = true;
  actionError.value = "";
  try {
    await http.patch(`/appointments/${selectedRequest.value.id}/reject`, {
      reason: rejectReason.value.trim(),
    });
    isConfirming.value = false;
    rejectReason.value = "";
    await loadAppointments();
  } catch (err) {
    actionError.value = (err as ApiError).message;
  } finally {
    actionLoading.value = false;
  }
}
</script>

<style scoped>
@import url("https://unpkg.com/boxicons@2.1.4/css/boxicons.min.css");

/* Style personnalisé pour la scrollbar horizontale */
.overflow-x-auto::-webkit-scrollbar {
  height: 8px;
}

.overflow-x-auto::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.overflow-x-auto::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.overflow-x-auto::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* Empêcher le scroll global */
.min-h-screen {
  overflow: hidden;
}
</style>
