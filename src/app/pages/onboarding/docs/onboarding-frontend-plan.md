# Plan de implementación frontend – Onboarding Soy Zen

## 1. Objetivo

Implementar un flujo de onboarding tipo wizard, completamente dinámico según lo que devuelve el backend, utilizando las plantillas de paso definidas en `OnboardingStepReference`:

- `WELCOME`
- `INPUT_NAME`
- `INPUT_EMAIL`
- `SINGLE_SELECT`
- `MULTI_SELECT`
- `INFO`
- `INFO_SELECT`
- `INFO_INPUT_EMAIL`
- `CONCLUSION`

El frontend no codifica el orden ni qué pasos existen; solo interpreta el payload (`steps`, `optionsByStep`, `responses`) y renderiza el componente correspondiente a cada `reference`.

## 2. Estructura de carpetas propuesta

`src/app/pages/onboarding`

- `onboarding.routes.ts` → definición de rutas del wizard.
- `onboarding.page.ts` (standalone component) → contenedor principal del wizard.
- `components/`
  - `layout-step/` → layout genérico de tarjeta central + fondo.
  - `welcome-step/` → plantilla para `WELCOME`.
  - `input-name-step/` → plantilla para `INPUT_NAME`.
  - `input-email-step/` → plantilla para `INPUT_EMAIL`
  - `info-input-email-step/` → plantilla para  `INFO_INPUT_EMAIL`
  - `single-select-step/` → plantilla para `SINGLE_SELECT`.
  - `multi-select-step/` → plantilla para `MULTI_SELECT`.
  - `info-step/` → plantilla para `INFO`.
  - `info-select-step/` → plantilla para `INFO_SELECT`.
  - `conclusion-step/` → plantilla para `CONCLUSION`.
- `services/`
  - `onboarding-api.service.ts` → llamadas HTTP a `/api/v1/onboarding`.
  - `onboarding-state.service.ts` → estado en memoria del wizard (pasos, progreso, respuesta actual, etc.).
- `models/`
  - `onboarding-step-reference.enum.ts` → enum `OnboardingStepReference`.
  - `onboarding-step.model.ts` → interfaces `OnboardingStep`, `OnboardingOption`, `OnboardingResponses`, etc., alineadas con `onboarding-api.md`.
- `guards/`
  - `onboarding-started.guard.ts` → asegura que exista `onboardingId`/`uuidSession` antes de entrar al wizard.
  - `onboarding-exit.guard.ts` → cambiar estado de onboarding a `ABANDONED/ABANDONADO` (no existe el endpoint para cambiarlo, pero se va a crear. Se va a llamar `PUT /api/v1/onboarding/{onboardingId}/exit`).
- `docs/` → documentación funcional y técnica (incluyendo este archivo).

## 3. Flujo general del wizard en el front

1. El usuario hace click en **“Comenzar mi camino”** en el home.
2. El front llama a `POST /api/v1/onboarding/start`:
   - Invitado: sin JWT.
   - Autenticado: con `Authorization: Bearer <JWT>`.
   - Se guarda en memoria (y opcionalmente en `localStorage`): `onboardingId`, `uuidSession`, `isAuthenticated`.
3. Se navega a la ruta `/onboarding`.
4. El `OnboardingPage` llama a `GET /api/v1/onboarding/{onboardingId}/steps` enviando:
   - `Authorization` (si aplica).
   - `X-Onboarding-Session` (si aplica).
5. El `OnboardingStateService` guarda:
   - `steps` (array ordenado por `order`).
   - `optionsByStep`.
   - `responses` (para precargar valores si el usuario vuelve).
   - `progress` y `totalStepsEstimated`.
6. El `OnboardingPage` determina el **step actual**:
   - Si hay progreso: el último `stepId` con respuesta incompleta o el siguiente al último respondido.
   - Si es sesión nueva: primer `step` del array.
7. El usuario responde y navega usando botones **Anterior / Continuar**:
   - Al hacer click en **Continuar**:
     - Se valida el formulario según `isRequired` y `regex` (si aplica).
     - Se arma el payload según `reference` (`textValue`, `optionId`, `optionIds`, `{}`…).
     - Se llama a `PUT /api/v1/onboarding/{onboardingId}/steps/{stepId}`.
     - Con la respuesta actualizada (`steps`, `responses`, `progress`), se mueve al siguiente step disponible.
   - Al hacer click en **Anterior**:
     - Se mueve al step anterior **solo si** no se ha respondido aún un step con `isFinalQuestion = true`.

## 4. Manejo de pasos especiales

- **Step con `isFinalQuestion = true` (email):**
  - Después de guardar la respuesta de email:
    - Se llama a `POST /api/v1/onboarding/{onboardingId}/complete`.
    - El front guarda `name`, `email` y `program` devueltos.
    - Se muestra el step `CONCLUSION` con esos datos.
  - Navegación hacia atrás queda deshabilitada para todos los steps con `order` menor.

- **Step `INFO_SELECT`:**
  - El backend puede devolver en `metadata.card_text` un texto ya resuelto según el primer objetivo (`$comment`).
  - El componente solo muestra la tarjeta usando el metadata recibido, sin lógica adicional.

- **Steps `WELCOME`, `INFO`, `CONCLUSION`:**
  - No envían datos de respuesta (`{}` en el `PUT`).
  - Solo actualizan progreso y permiten continuar.

## 5. Renderizado dinámico por referencia

En `OnboardingPage` definiremos un mapa `reference → componente`:

- `WELCOME` → `WelcomeStepComponent`.
- `INPUT_NAME` → `InputNameStepComponent`.
- `INPUT_EMAIL` → `InputEmailStepComponent`.
- `SINGLE_SELECT` → `SingleSelectStepComponent`.
- `MULTI_SELECT` → `MultiSelectStepComponent`.
- `INFO` → `InfoStepComponent`.
- `INFO_SELECT` → `InfoSelectStepComponent`.
- `INFO_INPUT_EMAIL` → `InfoInputEmailStepComponent`
- `CONCLUSION` → `ConclusionStepComponent`.

Cada componente de step recibirá por `@Input`:

- El `OnboardingStep` actual.
- Sus opciones (`optionsByStep[step.id]` si aplica).
- La respuesta precargada (si existe en `responses[step.id]`).

Cada step emitirá un evento `(submit)` con:

- `payload` para el `PUT`.
- Información mínima para actualizar estado local (por ejemplo, texto ya validado).

El `OnboardingPage` coordina:

1. Llamar a `OnboardingApiService.updateStep(onboardingId, stepId, payload)`.
2. Actualizar `OnboardingStateService` con la respuesta.
3. Calcular el step siguiente/anterior y actualizar la vista.

## 6. Manejo de sesión y reanudación

- Guardaremos `onboardingId` y `uuidSession` en `localStorage` bajo una clave tipo `soyzen_onboarding_session`.
- Al entrar al home, si el usuario ya tiene un onboarding en estado `INICIADO`, se puede:
  - Preguntar si desea continuar donde lo dejó.
  - O reanudar automáticamente llamando a `GET /onboarding/{id}/steps`.
- Para invitados:
  - Siempre enviar `X-Onboarding-Session` si lo tenemos almacenado.
- Para autenticados:
  - Siempre enviar JWT y, si hay `uuidSession`, también, para que el back decida.

## 7. Navegación y guards

- Ruta principal sugerida: `/onboarding` (sin parámetros). El step actual se maneja en estado interno, pero podría reflejarse en un query param `?step=<order>` si lo necesitamos.
- `OnboardingStartedGuard`:
  - Si no existe `onboardingId` en el estado:
    - Opcionalmente llama a `/start` y luego permite pasar.
    - O redirige al home para que se dispare `/start` desde el CTA.
- `OnboardingExitGuard` (opcional):
  - Antes de salir de `/onboarding`, verifica si hay progreso sin completar y muestra un modal de confirmación.

## 8. Próximos pasos de implementación

1. Crear `models/` con interfaces y el enum `OnboardingStepReference`.
2. Implementar `OnboardingApiService` siguiendo `onboarding-api.md`.
3. Implementar `OnboardingStateService` para centralizar estado del wizard.
4. Crear `onboarding.routes.ts` y `OnboardingPage` (standalone) que use `layout-step` como contenedor visual.
5. Implementar progresivamente los componentes de step comenzando por:
   - `welcome-step` (`WELCOME`).
   - `input-name-step` (`INPUT_NAME`).
   - `single-select-step` (`SINGLE_SELECT`).
   - `multi-select-step` (`MULTI_SELECT`).
6. Conectar el mapa `reference → componente` en `OnboardingPage`.
7. Implementar validaciones de navegación (no volver atrás luego del email, manejo de `isRequired`).
8. Implementar la integración con `POST /complete` y `POST /subscription-interest` desde la pantalla de conclusión.
