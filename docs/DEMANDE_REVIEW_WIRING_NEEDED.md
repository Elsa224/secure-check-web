# ACTION NEEDED: wire the appointment review screen to the API

**Flagged by:** deployment session, 2026-06-26 (during the `dev.securecheck.info` demo test)
**File:** `src/views/dashboard/Demande.vue` ("Liste des Demandes")
**Severity:** blocks the demo's review/validation flow — write path works, read/review path does not

## What works

The public booking form (`src/views/PriseRendezVous.vue`) successfully creates
appointments against the Node API v2 (`VITE_API_BASE_URL=https://dev-api.securecheck.info`).
Verified live: a submission returned reference `m2u3vxrtjin29c7`, status
"en attente de validation".

## The problem

`src/views/dashboard/Demande.vue` — the screen where an agent reviews and
validates a pending request — is still running on **mock data**. It has zero
API calls:

- The request list is a hardcoded array of 15 fake rows
  (`const requests = ref(Array.from({ length: 15 }, ...))`), with
  `user{i}@example.com`, randomuser.me photos, and hardcoded dates.
- The **Valider** button (`generateQrCard`) only flips local component state
  and builds a QR from a public `api.qrserver.com` URL. It does not send a
  validation to the backend.
- Delete (`removeRequest`) just filters the local array — no API call.

Consequence: appointments created from the public form (e.g. `m2u3vxrtjin29c7`)
do not appear in this list, and "validating" one from here does nothing
server-side.

## What it needs

Wire `Demande.vue` to the Node API v2 (reuse the same axios client used by
`PriseRendezVous.vue` / `src/services/http.ts`):

1. **List pending requests** — replace the mock `requests` array with a GET to
   the appointments endpoint, filtered to pending/"en attente de validation".
   Map the API fields to the table columns (email, contact, image, host,
   reason, status, createdAt).
2. **Validate / reject** — the **Valider** button should call the API's
   validate/approve endpoint for the selected appointment id; add a reject path
   if the API supports it. Drive the row's status badge from the API response.
3. **Delete** — back `removeRequest` with the API delete endpoint (or remove the
   action if the API has no delete).
4. Confirm the exact endpoint paths/verbs/payloads against the Node API v2
   (whoever owns the API v2 contract — same source as the PriseRendezVous write).

## Note on the current deploy

The dev deploy at `https://dev.securecheck.info` is live and was rebuilt from
the current `develop` branch on 2026-06-26. This review-wiring gap is a code
change in `Demande.vue`, not a deploy/config issue.
