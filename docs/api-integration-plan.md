# Plan d'intégration des endpoints API restants

> À exécuter **après la démo**. État de référence : seul l'endpoint public de
> prise de rendez-vous est branché (`src/services/api.ts`,
> `src/views/PriseRendezVous.vue`). Tout le reste du dashboard utilise des
> données codées en dur. Pas d'axios, pas de pinia, pas de garde de routeur.

## Avancement (branche `feature/api-integration`)

- ✅ **Phase 0 — Socle** : axios (`http.ts`), store Pinia (`auth.ts`), garde de routeur.
- ✅ **Phase 1 — Auth** : login (`Connexion.vue`) + logout (`Deconnexion.vue`).
- ✅ **Phase 2 — RDV staff** : `Demande.vue` (liste + approuver/refuser + QR).
- ✅ **Phase 3 — Users** : `UserList.vue` (GET) + `AddUser.vue` (POST).
- ✅ **Phase 4 — Check-in/out** : `QRManuel.vue` (scan + confirm). Scanner caméra
  (`ScannerQRCode.vue`) **différé** (nécessite une lib QR + accès caméra).
- ✅ **Phase 5 — Suivi public** : `SuiviRendezVous.vue` (`/suivi-rendez-vous/:reference?`).

> Reste à faire : inscription entreprise (`POST /auth/register`) — aucune UI de
> signup n'existe (Register.vue = formulaire visiteur) ; `GET /auth/me` au montage
> du dashboard ; scanner caméra ; CRUD Companies (backend « À venir »).

## État actuel (constaté)

| Domaine | État |
| --- | --- |
| Public — RDV (`POST .../appointments`, `GET .../hosts`) | ✅ Branché (fetch natif) |
| Auth (`register` / `login` / `me`) | ❌ Stub — `Connexion.vue` route vers `/dashboard` sans appel |
| Persistance du token JWT | ❌ Aucune (pas de localStorage / store) |
| Garde de routeur (`meta.requiresAuth`) | ❌ Meta présent mais aucun `beforeEach` |
| Users (`Utilisateur`, `AddUser`, `UserList`) | ❌ Mock / UI seule |
| Appointments staff (`Demande`, `RendezVous`) | ❌ Mock (15 demandes factices) |
| Scan / check-in (`Scanner`, `ScannerQRCode`) | ❌ Placeholder |
| Companies (`Entreprises`, `CompanyList`) | ❌ Mock — **pas d'API** (CRUD entreprises « À venir » côté backend) |

## Décisions (tranchées)

1. **Client HTTP** — **axios** (`src/services/http.ts`). Intercepteur de requête
   pour injecter le `Bearer`, intercepteur de réponse pour normaliser les erreurs
   (`{ message, details, status }`) et déconnecter sur `401`. Les endpoints
   **publics** (`PriseRendezVous.vue`) restent sur `fetch` (code démo qui marche,
   pas de churn).
2. **Gestion d'état / token** — **Pinia** (`src/stores/auth.ts`), persistance en
   **sessionStorage**. ⚠️ Le backend prévoit de passer aux **cookies httpOnly** :
   à ce moment-là, supprimer la persistance sessionStorage + l'en-tête
   Authorization et activer `withCredentials` (points de migration balisés en
   commentaire dans `http.ts` et `auth.ts`).
3. **Companies** — le CRUD entreprises est marqué « À venir » dans `docs/api.md`.
   À **garder en mock** jusqu'à ce que le backend l'expose ; ne pas le brancher
   dans ce chantier.

---

## Phase 0 — Socle (prérequis de tout le reste)

**Fichiers : `src/services/api.ts` (étendre), `src/services/http.ts` (nouveau),
`src/composables/useAuth.ts` (nouveau).**

1. Ajouter un helper générique dans la couche API :
   ```ts
   // request<T>(path, { method, body, auth }) → T
   // - préfixe API_V1
   // - Content-Type: application/json sur body
   // - injecte Authorization: Bearer <token> si auth=true
   // - parse JSON, normalise les erreurs ({ message, details, status })
   // - lève une AppError exploitable par l'UI (réutiliser le pattern
   //   message/details/network déjà écrit dans PriseRendezVous.vue)
   ```
2. `useAuth()` : `token`, `role`, `user` (ref/réactif), `login()`, `logout()`,
   `isAuthenticated`, persistance `localStorage`, réhydratation au démarrage.
3. **Garde de routeur** dans `src/router/index.ts` : `router.beforeEach` qui
   redirige vers `/connexion` si `meta.requiresAuth` et pas de token. (Option :
   garde par rôle via un `meta.roles`.)

---

## Phase 1 — Authentification

**Endpoints :** `POST /auth/login`, `POST /auth/register`, `GET /auth/me`.
**Fichiers :** `src/views/Connexion.vue`, `src/views/Register.vue` (le formulaire
d'inscription entreprise — **distinct** du RDV), `useAuth.ts`.

- `Connexion.vue` → `login()` : stocke `token`+`role`, redirige vers `/dashboard`,
  affiche l'erreur API (`401 Mot de passe incorrect`, etc.) en bannière inline.
- `Register.vue` (inscription **entreprise**) → `POST /auth/register`
  (`companyName, adminFirstName, adminLastName, email, password, phone?`), stocke
  le token renvoyé. ⚠️ Ne pas confondre avec `PriseRendezVous.vue` (visiteur).
- Au montage du dashboard : `GET /auth/me` pour réhydrater le profil
  (`companySlug` utile pour les liens publics).
- Remplacer le `router-link` direct vers `/dashboard` par un vrai flux.

---

## Phase 2 — Rendez-vous côté entreprise (cœur de la démo métier)

**Endpoints :** `GET /appointments?status=`, `PATCH /appointments/:slug/approve`,
`PATCH /appointments/:slug/reject` (`{ reason }`).
**Fichiers :** `src/views/dashboard/Demande.vue` (et/ou `RendezVous.vue`).

- Remplacer le tableau mock (15 entrées) par `GET /appointments` (auth).
- Filtre par statut via le query `?status=pending|approved|...`.
- Boutons **Approuver** (`PATCH .../approve` → renvoie le **QR code** data URL à
  afficher) et **Refuser** (`PATCH .../reject` avec motif saisi).
- États loading / erreur par ligne, rafraîchir la liste après action.

---

## Phase 3 — Utilisateurs (membres de l'entreprise)

**Endpoints :** `GET /users`, `GET /users/:slug`, `POST /users`.
**Fichiers :** `src/views/dashboard/components/UserList.vue`, `AddUser.vue`,
`Utilisateur.vue`.

- `UserList.vue` → `GET /users` (auth, scopé par `companyId` via token).
- `AddUser.vue` → `POST /users` (`firstName, lastName, email, password, role`),
  gérer `409` email déjà utilisé.
- Détail éventuel via `GET /users/:slug`.

---

## Phase 4 — Check-in / Check-out (scan QR agent de sécurité)

**Endpoints :** `POST /appointments/scan` (lecture), `POST /appointments/confirm`
(action). Body `{ qrToken }`.
**Fichiers :** `src/views/dashboard/components/ScannerQRCode.vue`, `QRManuel.vue`,
`Scanner.vue`.

- Après lecture du QR (lib caméra ou saisie manuelle `QRManuel`), `POST /scan`
  pour afficher les infos visiteur + `nextAction`.
- `POST /confirm` pour valider : 1er appel = check-in, 2e = check-out ; afficher
  le message + statut renvoyés.

---

## Phase 5 — Suivi public d'un RDV (optionnel / bonus)

**Endpoint :** `GET /visitors/appointments/:slug` (public).
**Fichier :** nouvelle vue publique `SuiviRendezVous.vue` + route
`/suivi-rendez-vous/:reference`.

- Permet au visiteur de suivre l'état via la **référence** renvoyée par
  `PriseRendezVous.vue` (boucle le parcours public). Idéal après la Phase 0.

---

## Hors périmètre (pour mémoire)

- **Companies CRUD** : backend « À venir » → rester en mock.
- HR (employés, présences, congés), Billing, Audit : phases backend ultérieures.

## Ordre conseillé

`Phase 0` (socle) → `Phase 1` (auth, débloque tout l'authentifié) →
`Phase 2` (RDV staff, valeur démo) → `Phase 3` (users) → `Phase 4` (scan) →
`Phase 5` (suivi public, bonus).
