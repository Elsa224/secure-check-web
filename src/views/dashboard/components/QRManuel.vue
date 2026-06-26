<template>
  <div class="bg-white p-6 rounded-lg shadow-md max-w-2xl">
    <h2 class="text-xl font-semibold mb-4 text-[#0297B8]">Validation manuelle UIDN</h2>

    <input
      v-model="qrToken"
      type="text"
      placeholder="Entrer le code (qrToken / UIDN)"
      class="w-full px-3 py-2 border border-gray-300 rounded-md mb-4 focus:ring-2 focus:ring-[#0297B8] focus:outline-none"
      @keyup.enter="scan"
    />
    <button
      @click="scan"
      :disabled="loading !== null"
      class="bg-[#0297B8] text-white px-6 py-2 rounded-lg hover:bg-[#02739A] transition disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {{ loading === "scan" ? "Lecture..." : "Scanner" }}
    </button>

    <!-- Erreur -->
    <p v-if="errorMessage" class="mt-4 text-sm text-red-600">{{ errorMessage }}</p>

    <!-- Résultat du check-in / check-out -->
    <div
      v-if="confirmMessage"
      class="mt-4 rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800"
    >
      {{ confirmMessage }}
    </div>

    <!-- Informations du visiteur après scan -->
    <div v-if="appointment" class="mt-6 border rounded-lg p-4">
      <div class="flex items-start gap-4">
        <img
          v-if="appointment.visitor.idCardFront"
          :src="appointment.visitor.idCardFront"
          alt="Pièce recto"
          class="h-20 w-32 object-cover rounded-md border"
        />
        <div class="text-sm text-gray-800 space-y-1">
          <p class="font-semibold text-base">
            {{ appointment.visitor.firstName }} {{ appointment.visitor.lastName }}
          </p>
          <p>{{ appointment.visitor.email }} — {{ appointment.visitor.phone }}</p>
          <p v-if="appointment.visitor.idNumber">Pièce : {{ appointment.visitor.idNumber }}</p>
          <p>Motif : {{ appointment.purpose || "—" }}</p>
          <p>Hôte : {{ appointment.host || "—" }}</p>
          <p>
            Statut :
            <span class="font-medium">{{ appointment.status }}</span>
          </p>
        </div>
      </div>

      <div class="mt-4">
        <button
          v-if="nextAction"
          @click="confirm"
          :disabled="loading !== null"
          class="bg-[#02739A] text-white px-6 py-2 rounded-lg hover:bg-[#025d7a] transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {{
            loading === "confirm"
              ? "Confirmation..."
              : nextAction === "check_in"
              ? "Confirmer le check-in"
              : "Confirmer le check-out"
          }}
        </button>
        <p v-else class="text-sm text-gray-500">Aucune action possible pour ce rendez-vous.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import http from "@/services/http";
import type { ApiError } from "@/services/http";

interface ScanVisitor {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idNumber?: string;
  idCardFront?: string;
  idCardBack?: string;
}
interface ScanAppointment {
  reference: string;
  status: string;
  scheduledAt?: string;
  purpose?: string;
  host?: string | null;
  visitor: ScanVisitor;
}
type NextAction = "check_in" | "check_out" | null;
interface ScanResponse {
  data: { appointment: ScanAppointment; nextAction: NextAction };
}
interface ConfirmResponse {
  message: string;
  data: { reference: string; status: string; action: string };
}

const qrToken = ref("");
const loading = ref<"scan" | "confirm" | null>(null);
const errorMessage = ref("");
const confirmMessage = ref("");
const appointment = ref<ScanAppointment | null>(null);
const nextAction = ref<NextAction>(null);

// Lecture seule : affiche les infos du visiteur.
async function scan() {
  if (!qrToken.value.trim()) {
    errorMessage.value = "Veuillez saisir le code du rendez-vous.";
    return;
  }
  loading.value = "scan";
  errorMessage.value = "";
  confirmMessage.value = "";
  appointment.value = null;
  nextAction.value = null;
  try {
    const { data } = await http.post<ScanResponse>("/appointments/scan", {
      qrToken: qrToken.value.trim(),
    });
    appointment.value = data.data.appointment;
    nextAction.value = data.data.nextAction;
  } catch (err) {
    errorMessage.value = (err as ApiError).message;
  } finally {
    loading.value = null;
  }
}

// Action : 1er appel = check-in, 2e = check-out (déterminé par le backend).
async function confirm() {
  loading.value = "confirm";
  errorMessage.value = "";
  try {
    const { data } = await http.post<ConfirmResponse>("/appointments/confirm", {
      qrToken: qrToken.value.trim(),
    });
    confirmMessage.value = data.message;
    // Réinitialise la fiche ; un nouveau scan reflètera le statut mis à jour.
    appointment.value = null;
    nextAction.value = null;
  } catch (err) {
    errorMessage.value = (err as ApiError).message;
  } finally {
    loading.value = null;
  }
}
</script>
