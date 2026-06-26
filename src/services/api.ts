// Couche API — SecureCheck
// Base URL configurable via VITE_API_BASE_URL, fallback sur l'API de dev.
export const API_BASE =
  import.meta.env.VITE_API_BASE_URL ?? "https://dev-api.securecheck.info";

// Toutes les routes métier sont versionnées sous /api/v1.
export const API_V1 = `${API_BASE}/api/v1`;
