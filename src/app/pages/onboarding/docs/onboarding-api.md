# Onboarding API – Soy Zen

Este documento describe cómo el frontend debe consumir el nuevo flujo de onboarding tipo wizard.

---

## 1. Conceptos generales

### 1.1. Tipos de usuario

- **Invitado**
  - No envía JWT.
  - Se identifica por un `uuidSession` que genera el backend.
- **Usuario autenticado (registrado o suscrito)**
  - Envía `Authorization: Bearer <JWT>`.
  - El backend decide qué pasos mostrar (por ejemplo, omitir pedir email si ya lo tiene).

### 1.2. Identificación de sesión

Para invitados y para reanudar sesiones:

```http
X-Onboarding-Session: <uuid_session>
```

El backend:

- Si hay JWT ⇒ usa el usuario autenticado.
- Si no hay JWT pero hay `X-Onboarding-Session` ⇒ busca onboarding por `uuidSession`.
- Si no hay nada ⇒ crea nuevo onboarding invitado y devuelve el `uuidSession`.

---

## 2. Estructura de las respuestas

### 2.1. Step

Objeto de `steps`:

```json
{
  "id": 3,
  "order": 300,
  "reference": "SINGLE_SELECT",
  "name": "Estado emocional",
  "isRequired": true,
  "isFinalQuestion": false,
  "active": true,
  "metadata": {
    "title": "¿Cómo te sientes, $name?",
    "subtitle": "Tu respuesta nos ayudará a ofrecerte el mejor contenido",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
  }
}
```

Campos:

- `id`: ID interno del paso.
- `order`:
  - Número que define el orden del wizard (100, 200, 300, …).
  - `null` para `INFO_SELECT`.
- `reference`:
  - `WELCOME`
  - `INPUT_NAME`
  - `INPUT_EMAIL`
  - `SINGLE_SELECT`
  - `MULTI_SELECT`
  - `INFO`
  - `INFO_SELECT`
  - `INFO_INPUT_EMAIL`
  - `CONCLUSION`
- `isRequired`: si el paso requiere respuesta para avanzar.
- `isFinalQuestion`: `true` solo para el paso de email que cierra el onboarding.
- `metadata`: JSON con todo lo necesario para la UI:
  - `title`, `subtitle`, `subtitle_2`
  - `input_label`, `placeholder` / `input_placeholder`
  - `card_title`, `card_text`, `card_input_label`, etc.
  - `next_button_text`, `previous_button_text`
  - `regex` para validar inputs (especialmente email)
  - placeholders: `$name`, `$email`, `$comment`.

### 2.2. Options

Respuesta incluye `optionsByStep`, un objeto donde la clave es `stepId`:

```json
"optionsByStep": {
  "3": [
    { "id": 10, "stepId": 3, "name": "Estresado/a", "order": 1, "active": true },
    { "id": 11, "stepId": 3, "name": "Ansioso/a", "order": 2, "active": true }
  ],
  "4": [
    {
      "id": 20,
      "stepId": 4,
      "name": "Relajarme con yoga",
      "order": 1,
      "active": true,
      "programId": 1
    }
  ]
}
```

- Para `MULTI_SELECT` de objetivos, cada opción puede tener `programId` que apunta a una guía personalizada.

### 2.3. Responses

Para precargar valores al reanudar:

```json
"responses": {
  "2": { "textValue": "Fabiana" },
  "3": { "optionIds": [10] },
  "4": { "optionIds": [20, 21] },
  "9": { "textValue": "correo@example.com" }
}
```

- Clave = `stepId`.
- Valor:
  - `optionIds`: IDs seleccionados.
  - `textValue`: texto del input (nombre, email, etc.).
  - `numericValue`: reservado para futuros numéricos.

---

## 3. Endpoints

Base path: `/api/v1/onboarding`

### 3.1. Iniciar o reanudar onboarding

#### Invitado

**Request**

```http
POST /api/v1/onboarding/start
X-Onboarding-Session: <uuid_session_opcional>
```

- Si no se envía `X-Onboarding-Session` ⇒ se crea nuevo onboarding.
- Si se envía y existe ⇒ se reutiliza.

**Response**

```json
{
  "onboardingId": 123,
  "uuidSession": "b5c1f1e6-0c8a-4e9e-8f06-...",
  "state": "INICIADO",
  "totalStepsEstimated": 0,
  "isAuthenticated": false
}
```

> Guardar `uuidSession` en el front y enviarlo en `X-Onboarding-Session` en las siguientes llamadas.

#### Usuario autenticado

**Request**

```http
POST /api/v1/onboarding/start
Authorization: Bearer <JWT>
```

**Response**

```json
{
  "onboardingId": 456,
  "uuidSession": "d2d4d93a-3e2b-4c10-...",
  "state": "INICIADO",
  "totalStepsEstimated": 0,
  "isAuthenticated": true
}
```

---

### 3.2. Obtener pasos, opciones, progreso y respuestas

**Request**

```http
GET /api/v1/onboarding/{onboardingId}/steps
Authorization: Bearer <JWT_opcional>
X-Onboarding-Session: <uuid_session_opcional>
```

**Response (ejemplo simplificado)**

```json
{
  "onboardingId": 123,
  "uuidSession": "b5c1f1e6-0c8a-4e9e-8f06-...",
  "totalStepsEstimated": 9,
  "progress": {
    "stepsSeen": 3,
    "percentage": 33
  },
  "steps": [
    { "id": 1, "order": 100, "reference": "WELCOME", "...": "..." },
    { "id": 2, "order": 200, "reference": "INPUT_NAME", "...": "..." },
    { "id": 3, "order": 300, "reference": "SINGLE_SELECT", "...": "..." }
  ],
  "optionsByStep": {
    "3": [ { "id": 10, "name": "Estresado/a", "order": 1 }, { "id": 11, "name": "Ansioso/a", "order": 2 } ],
    "4": [ { "id": 20, "name": "Relajarme con yoga", "order": 1, "programId": 1 } ]
  },
  "responses": {
    "2": { "textValue": "Fabiana" },
    "3": { "optionIds": [10] }
  }
}
```

Notas:

- `steps` ya viene filtrado según el contexto (invitado vs autenticado, si tiene nombre/email).
- `totalStepsEstimated` es el número de pasos que aplican a este onboarding (8, 9 o 10).

---

### 3.3. Guardar la respuesta de un paso

**Request**

```http
PUT /api/v1/onboarding/{onboardingId}/steps/{stepId}
Authorization: Bearer <JWT_opcional>
X-Onboarding-Session: <uuid_session_opcional>
Content-Type: application/json
```

**Body según tipo:**

- `WELCOME`, `INFO`, `CONCLUSION`:
  ```json
  {}
  ```
- `INPUT_NAME`:
  ```json
  { "textValue": "Fabiana" }
  ```
- `SINGLE_SELECT`:
  ```json
  { "optionId": 10 }
  ```
- `MULTI_SELECT` (objetivos):
  ```json
  { "optionIds": [20, 21] }
  ```
- `INPUT_EMAIL` / `INFO_INPUT_EMAIL`:
  ```json
  { "textValue": "correo@example.com" }
  ```

**Response**

Devuelve el mismo formato que `GET /steps` pero actualizado.

**Regla importante**

- Si ya se respondió un step con `isFinalQuestion = true` (el de email):
  - No se permite guardar cambios en pasos con `order` menor.
  - El front debe evitar navegar hacia atrás después del paso de email.

---

### 3.4. Completar onboarding

**Request**

```http
POST /api/v1/onboarding/{onboardingId}/complete
Authorization: Bearer <JWT_opcional>
X-Onboarding-Session: <uuid_session_opcional>
```

**Comportamiento backend**

1. Verifica que haya progreso y un correo electrónico válido.
2. Obtiene nombre y email desde los pasos de nombre/email o desde el perfil.
3. Determina el objetivo principal (primer `optionId` del paso de objetivos) y el programa asociado.
4. Crea o asocia un usuario con ese email si aún no existe y marca `createdViaOnboarding`.
5. Si hay programa, envía un correo con la guía personalizada.
6. Marca el onboarding como `COMPLETADO`.

**Response**

```json
{
  "onboardingId": 123,
  "name": "Fabiana",
  "email": "correo@example.com",
  "program": {
    "id": 1,
    "name": "Dormir mejor",
    "resourceUrl": "",
    "comment": "Según diversos estudios..."
  }
}
```

---

### 3.5. Marcar interés en la suscripción

**Request**

```http
POST /api/v1/onboarding/{onboardingId}/subscription-interest
Authorization: Bearer <JWT_opcional>
X-Onboarding-Session: <uuid_session_opcional>
```

**Response**

```json
{
  "onboardingId": 123,
  "subscriptionInterest": true
}
```

---

## 4. Flujo recomendado para el front

### 4.1. Invitado

1. `POST /onboarding/start` (sin JWT).
2. Guardar `onboardingId` + `uuidSession`.
3. `GET /onboarding/{id}/steps` para obtener pasos, opciones y respuestas.
4. En cada paso, al pulsar "Siguiente":
   - `PUT /onboarding/{id}/steps/{stepId}` con el payload adecuado.
5. En el último paso (email):
   - Guardar email (`PUT /steps/{stepId}`).
   - `POST /onboarding/{id}/complete`.
6. En pantalla de conclusión:
   - Si pulsa "Comenzar mi prueba gratis": `POST /onboarding/{id}/subscription-interest` y redirigir a la ruta de trial.

### 4.2. Usuario autenticado

- Igual que invitado, añadiendo siempre `Authorization: Bearer <JWT>`.
- El backend puede omitir paso de nombre/email dependiendo de los datos ya registrados.
