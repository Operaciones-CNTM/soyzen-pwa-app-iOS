## 2025-05-15 — Accesibilidad en reproductores multimedia
**Aprendizaje:** Los componentes de reproducción (Videogular) carecen de etiquetas ARIA nativas para sus controles personalizados. Es vital usar `[attr.aria-label]` para estados dinámicos como Play/Pause en Angular.
**Acción:** Aplicar siempre `aria-label` en español y `focus-visible:ring-white` en fondos oscuros para asegurar que los controles multimedia sean operables por teclado y lectores de pantalla.

## 2025-05-15 — Validación de Build en Entornos con Archivos Ignorados
**Aprendizaje:** El proyecto requiere archivos de entorno (`src/environments/environment.ts`) que están en `.gitignore`. Sin ellos, `npm run build` falla.
**Acción:** Crear un archivo de entorno temporal con la estructura mínima necesaria (firebaseConfig, apiUrl, etc.) para validar el build de producción antes de enviar, asegurándose de NO incluirlo en el commit final.

## 2025-05-15 — Autocomplete y Visibilidad en Formularios de Auth
**Aprendizaje:** Los formularios de login en móvil ganan mucha fluidez con `autocomplete` correcto, permitiendo que el gestor de contraseñas del SO actúe rápido. Además, el toggle de visibilidad de contraseña es una necesidad de accesibilidad y usabilidad crítica para evitar errores de entrada.
**Acción:** Implementar siempre `autocomplete` ("email", "current-password", "new-password") y botones de visibilidad con `aria-label` dinámico en campos sensibles.
