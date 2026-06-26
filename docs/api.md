# Documentation API — SecureCheck

Référence de toutes les routes de l'API REST.

- **Base URL (dev)** : `https://dev-api.securecheck.info`
- **Préfixe API** : `/api/v1` (l'API est versionnée)
- **Format** : JSON (`Content-Type: application/json`)
- **Auth** : JWT via en-tête `Authorization: Bearer <token>`

### Versionnement

L'API est versionnée par préfixe d'URL. La version courante est `v1` : toutes les routes métier sont accessibles sous `/api/v1/...`.

- `GET /api` — liste les versions disponibles.
- `GET /api/v1` — ping de la version v1.

Les futures versions (`v2`, …) seront ajoutées sans casser les versions existantes.

---

## Conventions

### Format des réponses

Toutes les réponses contiennent un champ `message` lisible, destiné à être affiché côté front pour situer l'utilisateur.

Succès (lecture / écriture de ressource) :

```json
{
  "success": true,
  "message": "Opération réussie",
  "data": { }
}
```

Succès d'authentification (`register` / `login`) — réponse simplifiée :

```json
{
  "success": true,
  "message": "Connexion réussie. Bienvenue Awa Kone",
  "token": "eyJhbGciOiJI...",
  "role": "company_admin"
}
```

Erreur :

```json
{
  "success": false,
  "message": "Description de l'erreur",
  "details": ["optionnel: détails de validation"]
}
```

### Codes HTTP


| Code | Signification                             |
| ---- | ----------------------------------------- |
| 200  | Succès                                    |
| 201  | Ressource créée                           |
| 400  | Requête invalide / validation échouée     |
| 401  | Non authentifié (token manquant/invalide) |
| 403  | Authentifié mais rôle insuffisant         |
| 404  | Ressource introuvable                     |
| 409  | Conflit (valeur déjà utilisée)            |
| 500  | Erreur interne                            |


### Rôles


| Rôle              | Valeur           | Description                      |
| ----------------- | ---------------- | -------------------------------- |
| Super Admin       | `super_admin`    | Gestion globale de la plateforme |
| Company Admin     | `company_admin`  | Gestion d'une entreprise         |
| Manager           | `manager`        | Validation des demandes          |
| Employé           | `employee`       | Actions RH personnelles          |
| Agent de sécurité | `security_agent` | Entrées/sorties des visiteurs    |


### En-têtes


| En-tête         | Requis quand            | Description                                          |
| --------------- | ----------------------- | ---------------------------------------------------- |
| `Content-Type`  | requêtes avec body      | `application/json`                                   |
| `Authorization` | routes protégées        | `Bearer <token>`                                     |
| `X-Company-Id`  | optionnel (Super Admin) | Cible une entreprise précise pour les routes scopées |


### Multi-tenant

Les routes scopées filtrent automatiquement les données par `companyId` (déduit du token).
Le `super_admin` n'est lié à aucune entreprise : il peut cibler une entreprise via l'en-tête `X-Company-Id` ou le paramètre `?companyId=`.

---

## Vue d'ensemble des routes


| Méthode | Route                                           | Auth   | Rôles autorisés                                     | Description                                         |
| ------- | ----------------------------------------------- | ------ | --------------------------------------------------- | --------------------------------------------------- |
| GET     | `/health`                                       | —      | public                                              | État du serveur                                     |
| GET     | `/api`                                          | —      | public                                              | Liste des versions disponibles                      |
| GET     | `/api/v1`                                       | —      | public                                              | Ping de l'API v1                                    |
| POST    | `/api/v1/auth/register`                         | —      | public                                              | Crée une entreprise + Company Admin                 |
| POST    | `/api/v1/auth/login`                            | —      | public                                              | Connexion, renvoie un JWT                           |
| GET     | `/api/v1/auth/me`                               | Bearer | tous (authentifié)                                  | Profil de l'utilisateur connecté                    |
| GET     | `/api/v1/users`                                 | Bearer | super_admin, company_admin, manager                 | Liste les utilisateurs de l'entreprise              |
| GET     | `/api/v1/users/:slug`                           | Bearer | super_admin, company_admin, manager                 | Détail d'un utilisateur (par slug)                  |
| POST    | `/api/v1/users`                                 | Bearer | super_admin, company_admin                          | Crée un utilisateur                                 |
| GET     | `/api/v1/visitors/companies/:slug/hosts`        | —      | public                                              | Liste des hôtes (employés) à choisir                |
| POST    | `/api/v1/visitors/companies/:slug/appointments` | —      | public                                              | RDV avec le slug entreprise dans l'URL (recommandé) |
| POST    | `/api/v1/visitors/appointments`                 | —      | public                                              | RDV avec `companySlug` dans le body/query           |
| GET     | `/api/v1/visitors/appointments/:slug`           | —      | public                                              | Suivi d'un rendez-vous (par référence)              |
| GET     | `/api/v1/appointments`                          | Bearer | super_admin, company_admin, manager, security_agent | Liste des rendez-vous de l'entreprise               |
| PATCH   | `/api/v1/appointments/:slug/approve`            | Bearer | super_admin, company_admin, manager                 | Approuve un rendez-vous + génère le QR              |
| PATCH   | `/api/v1/appointments/:slug/reject`             | Bearer | super_admin, company_admin, manager                 | Refuse un rendez-vous                               |
| POST    | `/api/v1/appointments/scan`                     | Bearer | super_admin, company_admin, manager, security_agent | Lecture seule : infos visiteur + action possible    |
| POST    | `/api/v1/appointments/confirm`                  | Bearer | super_admin, company_admin, manager, security_agent | Confirme l'action : 1er = check-in, 2e = check-out  |


---

## Système

### GET `/health`

Vérifie que le serveur répond.

- **Auth** : non

**Réponse** `200`

```json
{ "status": "ok", "uptime": 12.34 }
```

### GET `/api`

Liste les versions disponibles de l'API.

- **Auth** : non

**Réponse** `200`

```json
{ "success": true, "message": "API SecureCheck", "versions": ["v1"] }
```

### GET `/api/v1`

Ping de la version v1 de l'API.

- **Auth** : non

**Réponse** `200`

```json
{ "success": true, "message": "API SecureCheck v1 opérationnelle" }
```

---

## Auth — `/api/v1/auth`

### POST `/api/v1/auth/register`

Crée une nouvelle entreprise (tenant) et son premier utilisateur avec le rôle `company_admin`. Renvoie un token directement utilisable.

- **Auth** : non

**Body**


| Champ            | Type   | Requis | Description                |
| ---------------- | ------ | ------ | -------------------------- |
| `companyName`    | string | oui    | Nom de l'entreprise        |
| `adminFirstName` | string | oui    | Prénom de l'administrateur |
| `adminLastName`  | string | oui    | Nom de l'administrateur    |
| `email`          | string | oui    | Email de l'administrateur  |
| `password`       | string | oui    | Mot de passe               |
| `phone`          | string | non    | Téléphone de l'entreprise  |


**Requête**

```json
{
  "companyName": "Acme CI",
  "adminFirstName": "Awa",
  "adminLastName": "Kone",
  "email": "admin@acme.ci",
  "password": "Secret123"
}
```

**Réponse** `201`

```json
{
  "success": true,
  "message": "Inscription réussie. Bienvenue Awa Kone",
  "token": "eyJhbGciOiJI...",
  "role": "company_admin"
}
```

**Erreurs**

- `400` — champ obligatoire manquant (`message`: "companyName, adminFirstName, adminLastName, email et password sont requis")
- `409` — email déjà utilisé dans cette entreprise

---

### POST `/api/v1/auth/login`

Authentifie un utilisateur et renvoie un JWT.

- **Auth** : non

**Body**


| Champ      | Type   | Requis | Description  |
| ---------- | ------ | ------ | ------------ |
| `email`    | string | oui    | Email        |
| `password` | string | oui    | Mot de passe |


**Requête**

```json
{ "email": "admin@acme.ci", "password": "Secret123" }
```

**Réponse** `200`

```json
{
  "success": true,
  "message": "Connexion réussie. Bienvenue Awa Kone",
  "token": "eyJhbGciOiJI...",
  "role": "company_admin"
}
```

**Erreurs** (le champ `message` indique précisément la cause)


| Code | `message`                                      | Cause               |
| ---- | ---------------------------------------------- | ------------------- |
| 400  | `email et password sont requis`                | Champ manquant      |
| 401  | `Aucun compte n'est lié à cette adresse email` | Email inconnu       |
| 401  | `Mot de passe incorrect`                       | Mot de passe erroné |
| 403  | `Ce compte est désactivé`                      | Compte inactif      |


---

### GET `/api/v1/auth/me`

Renvoie le profil de l'utilisateur authentifié,

- **Auth** : `Bearer`

**Réponse** `200`

```json
{
  "success": true,
  "message": "Profil récupéré",
  "data": {
    "id": "6a3d29efddbe081e1cf87381",
    "slug": "2o5iass4ni59tfq",
    "role": "company_admin",
    "companyId": "6a3d29efddbe081e1cf87380",
    "email": "admin@acme.ci",
    "companyName": "Acme CI",
    "companySlug": "acme-ci"
  }
}
```

| Champ         | Description                                                        |
| ------------- | ------------------------------------------------------------------ |
| `id`          | Identifiant Mongo de l'utilisateur                                 |
| `slug`        | Slug de l'utilisateur (identifiant public)                         |
| `role`        | Rôle de l'utilisateur                                              |
| `companyId`   | Identifiant de l'entreprise (`null` si aucune, ex. super_admin)    |
| `email`       | Email de l'utilisateur                                             |
| `companyName` | Nom de l'entreprise (`null` si aucune)                             |
| `companySlug` | Slug de l'entreprise, utile pour le lien public (`null` si aucune) |

**Erreurs**

- `401` — token manquant, invalide ou expiré

---

## Users — `/api/v1/users`

Toutes les routes nécessitent une authentification et sont scopées par `companyId`.

### GET `/api/v1/users`

Liste les utilisateurs de l'entreprise courante (triés du plus récent au plus ancien).

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`, `manager`

**Réponse** `200`

```json
{
  "success": true,
  "message": "Liste des utilisateurs récupérée",
  "data": [
    {
      "_id": "6a3d29f0ddbe081e1cf87382",
      "slug": "k3m9x1qz7p2v8df",
      "companyId": "6a3d29efddbe081e1cf87380",
      "firstName": "Koffi",
      "lastName": "Yao",
      "email": "agent@acme.ci",
      "role": "security_agent",
      "isActive": true
    }
  ]
}
```

---

### GET `/api/v1/users/:slug`

Détail d'un utilisateur de l'entreprise courante, identifié par son `slug` (chaîne de 15 caractères générée automatiquement à la création).

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`, `manager`

**Paramètres de chemin**


| Param  | Type   | Description                           |
| ------ | ------ | ------------------------------------- |
| `slug` | string | Slug de l'utilisateur (15 caractères) |


**Réponse** `200`

```json
{
  "success": true,
  "message": "Utilisateur récupéré",
  "data": {
    "_id": "6a3d29f0ddbe081e1cf87382",
    "slug": "k3m9x1qz7p2v8df",
    "companyId": "6a3d29efddbe081e1cf87380",
    "firstName": "Koffi",
    "lastName": "Yao",
    "email": "agent@acme.ci",
    "role": "security_agent",
    "isActive": true
  }
}
```

**Erreurs**

- `404` — utilisateur introuvable (slug inconnu ou hors de l'entreprise)

---

### POST `/api/v1/users`

Crée un utilisateur rattaché à l'entreprise courante.

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`

**Body**


| Champ       | Type   | Requis | Description                                                |
| ----------- | ------ | ------ | ---------------------------------------------------------- |
| `firstName` | string | oui    | Prénom                                                     |
| `lastName`  | string | oui    | Nom                                                        |
| `email`     | string | oui    | Email (unique dans l'entreprise)                           |
| `password`  | string | oui    | Mot de passe                                               |
| `role`      | string | oui    | `company_admin`, `manager`, `employee` ou `security_agent` |


**Requête**

```json
{
  "firstName": "Koffi",
  "lastName": "Yao",
  "email": "agent@acme.ci",
  "password": "Secret123",
  "role": "security_agent"
}
```

**Réponse** `201`

```json
{
  "success": true,
  "message": "Utilisateur créé avec succès",
  "data": {
    "_id": "6a3d29f0ddbe081e1cf87382",
    "slug": "k3m9x1qz7p2v8df",
    "companyId": "6a3d29efddbe081e1cf87380",
    "firstName": "Koffi",
    "lastName": "Yao",
    "email": "agent@acme.ci",
    "role": "security_agent",
    "isActive": true
  }
}
```

**Erreurs**

- `400` — champ manquant ou rôle invalide
- `403` — rôle insuffisant
- `409` — email déjà utilisé dans cette entreprise

---

## Visiteurs (rendez-vous)

Parcours d'un visiteur qui souhaite se rendre dans une entreprise :

1. **Public** — le visiteur soumet une demande de rendez-vous (`POST /api/v1/visitors/appointments`) en indiquant le `companySlug`. Le rendez-vous est créé au statut `pending` et une **référence** (slug) lui est renvoyée.
2. **Public** — le visiteur suit l'état de sa demande (`GET /api/v1/visitors/appointments/:slug`).
3. **Entreprise** — un membre du staff approuve (`PATCH .../approve`, ce qui génère le **QR code**) ou refuse (`PATCH .../reject`).
4. **Agent de sécurité** — au jour de la visite, l'agent scanne le QR (`POST .../scan`) pour **voir les infos du visiteur**, puis confirme (`POST .../confirm`) : 1re confirmation = **check-in**, 2e = **check-out**.
5. (À venir) — à l'arrivée, l'agent de sécurité scanne le QR pour le check-in, puis le check-out à la sortie.

Statuts possibles : `pending`, `approved`, `rejected`, `cancelled`, `checked_in`, `checked_out`.

### GET `/api/v1/visitors/companies/:slug/hosts`

Liste les employés d'une entreprise (avec leur rôle) afin que le visiteur puisse choisir la personne à voir.

- **Auth** : non

**Réponse** `200`

```json
{
  "success": true,
  "message": "Liste des hôtes récupérée",
  "data": {
    "company": "Acme CI",
    "hosts": [
      { "slug": "tcnpy40sf0hjs74", "firstName": "Awa", "lastName": "Kone", "role": "company_admin" },
      { "slug": "k3m9x1qz7p2v8df", "firstName": "Koffi", "lastName": "Yao", "role": "manager" }
    ]
  }
}
```

**Erreurs**

- `404` — `slug` d'entreprise inconnu

---

### POST `/api/v1/visitors/companies/:slug/appointments` (recommandé)

Identique à `POST /api/v1/visitors/appointments`, mais le slug de l'entreprise est passé **dans l'URL** (pratique pour un lien/QR public par entreprise : `…/rdv/:slug`). Le visiteur n'a donc pas à saisir le slug. Dans ce cas, `companySlug` n'est pas requis dans le body.

---

### POST `/api/v1/visitors/appointments`

Demande publique de rendez-vous par un visiteur (aucune authentification).

- **Auth** : non
- **Content-Type** : `application/json` **ou** `multipart/form-data` (pour uploader les fichiers de pièce d'identité)
- **Source du slug** : `companySlug` peut être fourni dans le **body**, en **query** (`?companySlug=...`), ou via l'URL avec la route `/companies/:slug/appointments`.

**Body**


| Champ         | Type        | Requis | Description                                            |
| ------------- | ----------- | ------ | ------------------------------------------------------ |
| `companySlug` | string      | oui    | Slug de l'entreprise visitée                           |
| `firstName`   | string      | oui    | Prénom du visiteur                                     |
| `lastName`    | string      | oui    | Nom du visiteur                                        |
| `phone`       | string      | oui    | Téléphone du visiteur                                  |
| `email`       | string      | oui    | Email du visiteur                                      |
| `date`        | string      | oui    | Date souhaitée (`YYYY-MM-DD`)                          |
| `time`        | string      | oui    | Heure souhaitée (`HH:mm`)                              |
| `hostSlug`    | string      | non    | Slug de l'employé choisi (voir l'endpoint des hôtes)   |
| `host`        | string      | non    | Nom libre de la personne à voir (si pas de `hostSlug`) |
| `purpose`     | string      | non    | Motif / raison de la visite                            |
| `idNumber`    | string      | non    | Numéro de la pièce d'identité                          |
| `idCardFront` | file/string | non    | Pièce recto — fichier image uploadé, ou URL/data URL   |
| `idCardBack`  | file/string | non    | Pièce verso — fichier image uploadé, ou URL/data URL   |


> Si `hostSlug` est fourni et valide, le nom de l'hôte est automatiquement dérivé de l'employé (et prime sur `host`).

> **Pièces d'identité** : en `multipart/form-data`, envoyez `idCardFront` / `idCardBack` comme fichiers (images, max 5 Mo) — ils sont convertis et stockés en data URL base64. En JSON, vous pouvez aussi passer directement une URL ou une data URL. Le système de fichiers de l'hébergement étant éphémère, aucun fichier n'est écrit sur disque.

**Requête (JSON minimal)**

```json
{
  "companySlug": "acme-ci",
  "firstName": "Jean",
  "lastName": "Bedel",
  "phone": "+2250700000000",
  "email": "jean.bedel@mail.com",
  "date": "2026-07-01",
  "time": "09:30",
  "hostSlug": "tcnpy40sf0hjs74"
}
```

**Requête (upload de fichiers)**

```bash
curl -X POST http://localhost:3000/api/v1/visitors/appointments \
  -F "companySlug=acme-ci" \
  -F "firstName=Jean" -F "lastName=Bedel" \
  -F "phone=+2250700000000" -F "email=jean.bedel@mail.com" \
  -F "date=2026-07-01" -F "time=09:30" \
  -F "hostSlug=tcnpy40sf0hjs74" \
  -F "idCardFront=@/chemin/recto.jpg" \
  -F "idCardBack=@/chemin/verso.jpg"
```

**Réponse** `201`

```json
{
  "success": true,
  "message": "Demande de rendez-vous envoyée à Acme CI. Elle est en attente de validation.",
  "data": {
    "reference": "k3m9x1qz7p2v8df",
    "status": "pending",
    "purpose": "Entretien d'embauche",
    "scheduledAt": "2026-07-01T09:30:00.000Z",
    "visitor": {
      "firstName": "Jean",
      "lastName": "Bedel",
      "email": "jean.bedel@mail.com",
      "phone": "+2250700000000"
    },
    "host": "Awa Kone"
  }
}
```

**Erreurs**

- `400` — champ requis manquant (`companySlug, firstName, lastName, phone, email, date, time`), date/heure invalide, ou date dans le passé
- `404` — `companySlug` inconnu, ou `hostSlug` inconnu dans cette entreprise

---

### GET `/api/v1/visitors/appointments/:slug`

Suivi public d'un rendez-vous via sa référence.

- **Auth** : non

**Paramètres de chemin**


| Param  | Type   | Description              |
| ------ | ------ | ------------------------ |
| `slug` | string | Référence du rendez-vous |


**Réponse** `200`

```json
{
  "success": true,
  "message": "Rendez-vous récupéré",
  "data": {
    "reference": "k3m9x1qz7p2v8df",
    "status": "approved",
    "purpose": "Entretien d'embauche",
    "scheduledAt": "2026-07-01T09:30:00.000Z",
    "visitor": { "firstName": "Jean", "lastName": "Bedel", "email": "jean.bedel@mail.com", "phone": null },
    "host": null,
    "rejectionReason": null,
    "checkInAt": null,
    "checkOutAt": null,
    "durationMinutes": null
  }
}
```

**Erreurs**

- `404` — référence inconnue

---

## Rendez-vous (côté entreprise) — `/api/v1/appointments`

Routes authentifiées et scopées par `companyId`.

### GET `/api/v1/appointments`

Liste les rendez-vous de l'entreprise courante (du plus récent au plus ancien).

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`, `manager`, `security_agent`

**Query (optionnel)**


| Param    | Type   | Description                                  |
| -------- | ------ | -------------------------------------------- |
| `status` | string | Filtre par statut (`pending`, `approved`, …) |


**Réponse** `200` — tableau de rendez-vous. Vue **staff** : en plus des champs du suivi public, l'objet `visitor` contient `idNumber`, `idCardFront` et `idCardBack` (pour vérification d'identité par l'agent).

---

### PATCH `/api/v1/appointments/:slug/approve`

Approuve un rendez-vous `pending` et génère le QR code (image en data URL).

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`, `manager`

**Réponse** `200`

```json
{
  "success": true,
  "message": "Rendez-vous approuvé",
  "data": {
    "reference": "k3m9x1qz7p2v8df",
    "status": "approved",
    "purpose": "Entretien d'embauche",
    "scheduledAt": "2026-07-01T09:30:00.000Z",
    "qr": "data:image/png;base64,iVBORw0KGgoAAAANS..."
  }
}
```

**Erreurs**

- `400` — le rendez-vous n'est pas au statut `pending`
- `404` — rendez-vous introuvable

---

### PATCH `/api/v1/appointments/:slug/reject`

Refuse un rendez-vous `pending` avec un motif.

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`, `manager`

**Body**


| Champ    | Type   | Requis | Description    |
| -------- | ------ | ------ | -------------- |
| `reason` | string | oui    | Motif du refus |


**Réponse** `200`

```json
{
  "success": true,
  "message": "Rendez-vous refusé",
  "data": {
    "reference": "k3m9x1qz7p2v8df",
    "status": "rejected",
    "rejectionReason": "Créneau indisponible"
  }
}
```

**Erreurs**

- `400` — motif manquant, ou rendez-vous pas au statut `pending`
- `404` — rendez-vous introuvable

---

## Check-in / Check-out (scan QR par l'agent de sécurité)

L'agent de sécurité scanne le **QR code** présenté par le visiteur (le QR encode le `qrToken` du rendez-vous). Le flux se fait en **deux temps** :

1. **Scan** (`POST /scan`, lecture seule) → l'app affiche les **informations du visiteur** (identité, pièce recto/verso, motif, hôte) et l'action possible. L'agent vérifie que la personne correspond à sa pièce.
2. **Confirmation** (`POST /confirm`, action) → l'agent valide. Une **seule route** gère l'entrée et la sortie : 1er appel = check-in, 2e = check-out.

Cycle de statut : `approved` → (confirm) → `checked_in` → (confirm) → `checked_out`.

Le backend retrouve le rendez-vous **dans l'entreprise de l'agent** (isolation multi-tenant). Les deux routes attendent le `qrToken` dans le **body** (`{ "qrToken": "..." }`) ou en query (`?qrToken=...`).

### POST `/api/v1/appointments/scan` (lecture seule)

Affiche les informations du visiteur sans rien modifier. À appeler juste après le scan du QR.

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`, `manager`, `security_agent`

**Réponse** `200`

```json
{
  "success": true,
  "message": "Visiteur reconnu. Vérifiez son identité puis confirmez le check-in.",
  "data": {
    "appointment": {
      "reference": "k3m9x1qz7p2v8df",
      "status": "approved",
      "scheduledAt": "2026-07-02T09:30:00.000Z",
      "purpose": "Réunion",
      "host": "Awa Koné",
      "visitor": {
        "firstName": "Jean",
        "lastName": "Visiteur",
        "email": "jean@mail.com",
        "phone": "+225...",
        "idNumber": "CI123456",
        "idCardFront": "data:image/png;base64,...",
        "idCardBack": "data:image/png;base64,..."
      }
    },
    "nextAction": "check_in"
  }
}
```

`nextAction` vaut `"check_in"` (statut `approved`), `"check_out"` (statut `checked_in`) ou `null` (aucune action possible, ex. déjà `checked_out`).

### POST `/api/v1/appointments/confirm` (action)

Effectue l'opération déterminée automatiquement par le statut. 1er appel = check-in, 2e appel = check-out.

- **Auth** : `Bearer`
- **Rôles** : `super_admin`, `company_admin`, `manager`, `security_agent`

**Réponse** `200` **— check-in**

```json
{
  "success": true,
  "message": "Check-in enregistré pour Jean Visiteur",
  "data": {
    "reference": "k3m9x1qz7p2v8df",
    "status": "checked_in",
    "checkInAt": "2026-07-02T09:31:00.000Z",
    "action": "check_in"
  }
}
```

**Réponse** `200` **— check-out**

```json
{
  "success": true,
  "message": "Check-out enregistré pour Jean Visiteur",
  "data": {
    "reference": "k3m9x1qz7p2v8df",
    "status": "checked_out",
    "checkInAt": "2026-07-02T09:31:00.000Z",
    "checkOutAt": "2026-07-02T10:15:00.000Z",
    "durationMinutes": 44,
    "action": "check_out"
  }
}
```

**Erreurs**

- `400` — `qrToken` manquant ; visite déjà terminée (déjà `checked_out`) ; rendez-vous non approuvé
- `404` — QR invalide / rendez-vous introuvable dans cette entreprise

---

## Notifications (emails)

Des notifications par email sont déclenchées automatiquement par le cycle de vie des rendez-vous.

> **État actuel** : le transport email est un *stub* — les messages ne sont pas réellement envoyés, ils sont **loggés dans la console** du serveur (voir `src/modules/notifications/mailer.js`). Le branchement SMTP réel (ex. nodemailer via `MAIL_FROM` / `SMTP_`*) sera ajouté plus tard sans toucher au reste.


| Événement                         | Destinataire                 | Contenu                                                    |
| --------------------------------- | ---------------------------- | ---------------------------------------------------------- |
| Création d'un RDV (`pending`)     | Visiteur                     | Confirmation de réception + référence                      |
| Création d'un RDV (`pending`)     | Entreprise (`company.email`) | Nouvelle demande à valider                                 |
| Approbation d'un RDV (`approved`) | Visiteur                     | **QR code** à présenter à l'accueil (check-in / check-out) |
| Approbation d'un RDV (`approved`) | Entreprise (`company.email`) | **QR code** du visiteur (scan par l'agent de sécurité)     |


Les échecs d'envoi n'interrompent jamais la création/approbation du rendez-vous (ils sont seulement loggés).

---

## Statut d'implémentation


| Domaine                                   | Statut                                    |
| ----------------------------------------- | ----------------------------------------- |
| Auth (register / login / me)              | Implémenté                                |
| Users (CRUD partiel)                      | Implémenté (list, get, create)            |
| Companies (CRUD Super Admin)              | À venir                                   |
| Visitors — rendez-vous + approbation + QR | Implémenté                                |
| Notifications email (logique)             | Implémenté (transport stub, SMTP à venir) |
| Visitors — check-in / check-out (scan QR) | Implémenté                                |
| HR (employés, présences, congés)          | Phase 2                                   |
| Notifications / Billing / Audit           | Phases ultérieures                        |


> Ce document sera enrichi au fur et à mesure de l'ajout des modules.

