<template>
  <div class="p-6 max-w-5xl mx-auto bg-white w-full rounded-lg shadow-lg">
    <!-- Bouton Retour aligné à droite -->
    <div class="flex mb-4">
      <router-link
        to="/app/utilisateur/list"
        class="inline-flex items-center gap-2 text-[#0297B8] font-medium"
      >
        <i class="bx bx-arrow-back text-lg"></i> Retour
      </router-link>
    </div>

    <!-- Bannières succès / erreur -->
    <div
      v-if="successMessage"
      class="mb-4 rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800"
    >
      {{ successMessage }}
    </div>
    <div
      v-if="errorMessage"
      class="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800"
    >
      {{ errorMessage }}
      <ul v-if="errorDetails.length" class="mt-1 list-disc list-inside">
        <li v-for="(d, i) in errorDetails" :key="i">{{ d }}</li>
      </ul>
    </div>

    <form @submit.prevent="submitUser" class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
      <div>
        <label class="block font-medium">Prénoms <span class="text-red-500">*</span></label>
        <input
          v-model="form.firstName"
          type="text"
          placeholder="Prénoms"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        />
      </div>
      <div>
        <label class="block font-medium">Nom <span class="text-red-500">*</span></label>
        <input
          v-model="form.lastName"
          type="text"
          placeholder="Nom"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        />
      </div>
      <div>
        <label class="block font-medium">Email <span class="text-red-500">*</span></label>
        <input
          v-model="form.email"
          type="email"
          placeholder="Email"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        />
      </div>
      <div>
        <label class="block font-medium">Titre</label>
        <input
          v-model="form.title"
          type="text"
          placeholder="Titre"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        />
      </div>
      <div>
        <label class="block font-medium">Rôle <span class="text-red-500">*</span></label>
        <select
          v-model="form.role"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        >
          <option value="">Sélectionner...</option>
          <option value="company_admin">Administrateur</option>
          <option value="manager">Manager</option>
          <option value="employee">Employé</option>
          <option value="security_agent">Agent de sécurité</option>
        </select>
      </div>
      <div>
        <label class="block font-medium">Mot de passe <span class="text-red-500">*</span></label>
        <input
          v-model="form.password"
          type="password"
          placeholder="Mot de passe"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        />
      </div>
      <div>
        <label class="block font-medium">Numéro de téléphone</label>
        <input
          v-model="form.phone"
          type="text"
          placeholder="Numéro de téléphone"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        />
      </div>
      <div>
        <label class="block font-medium">Entreprise</label>
        <input
          v-model="form.company"
          type="text"
          placeholder="Entreprise"
          class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0297B8] bg-gray-200"
        />
      </div>
    </form>

    <div class="mt-6 text-center">
      <button
        type="button"
        @click="submitUser"
        :disabled="loading"
        class="border-2 border-[#0297B8] bg-[#0297B8] text-white px-6 py-2 rounded-lg font-semibold hover:bg-[#0297B8] hover:text-white transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {{ loading ? "Ajout..." : "Ajouter un utilisateur" }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import http from "@/services/http";
import type { ApiError } from "@/services/http";

const router = useRouter();

// Champs `title`, `phone`, `company` restent dans l'UI mais ne sont pas
// envoyés (l'API POST /users n'attend que firstName/lastName/email/password/role).
const form = ref({
  firstName: "",
  lastName: "",
  email: "",
  title: "",
  role: "",
  password: "",
  phone: "",
  company: "",
});

const loading = ref(false);
const errorMessage = ref("");
const errorDetails = ref<string[]>([]);
const successMessage = ref("");

async function submitUser() {
  errorMessage.value = "";
  errorDetails.value = [];
  successMessage.value = "";

  const f = form.value;
  if (!f.firstName || !f.lastName || !f.email || !f.role || !f.password) {
    errorMessage.value =
      "Veuillez remplir les champs obligatoires : prénoms, nom, email, rôle et mot de passe.";
    return;
  }

  loading.value = true;
  try {
    await http.post("/users", {
      firstName: f.firstName,
      lastName: f.lastName,
      email: f.email,
      password: f.password,
      role: f.role,
    });
    successMessage.value = "Utilisateur créé avec succès.";
    router.push("/app/utilisateur/list");
  } catch (err) {
    const e = err as ApiError;
    errorMessage.value = e.message;
    errorDetails.value = e.details ?? [];
  } finally {
    loading.value = false;
  }
}
</script>
