## 2025-05-15 — Accesibilidad en reproductores multimedia
**Aprendizaje:** Los componentes de reproducción (Videogular) carecen de etiquetas ARIA nativas para sus controles personalizados. Es vital usar `[attr.aria-label]` para estados dinámicos como Play/Pause en Angular.
**Acción:** Aplicar siempre `aria-label` en español y `focus-visible:ring-white` en fondos oscuros para asegurar que los controles multimedia sean operables por teclado y lectores de pantalla.

## 2025-05-15 — Validación de Build en Entornos con Archivos Ignorados
**Aprendizaje:** El proyecto requiere archivos de entorno (`src/environments/environment.ts`) que están en `.gitignore`. Sin ellos, `npm run build` falla.
**Acción:** Crear un archivo de entorno temporal con la estructura mínima necesaria (firebaseConfig, apiUrl, etc.) para validar el build de producción antes de enviar, asegurándose de NO incluirlo en el commit final.

## 2025-05-15 — Autocomplete y Visibilidad en Formularios de Auth
**Aprendizaje:** Los formularios de login en móvil ganan mucha fluidez con `autocomplete` correcto, permitiendo que el gestor de contraseñas del SO actúe rápido. Además, el toggle de visibilidad de contraseña es una necesidad de accesibilidad y usabilidad crítica para evitar errores de entrada.
**Acción:** Implementar siempre `autocomplete` ("email", "current-password", "new-password") y botones de visibilidad con `aria-label` dinámico en campos sensibles.

## 2025-05-16 — Accesibilidad en resultados de búsqueda y listas
**Aprendizaje:** Los resultados de búsqueda dinámicos a menudo se ignoran por lectores de pantalla si no tienen roles semánticos. El uso de `role="listbox"` y `role="option"` mejora drásticamente la navegación.
**Acción:** En componentes de búsqueda o selección, usar siempre `role="listbox"` para el contenedor y `role="option"` para los elementos, asegurando que sean focusables con `tabindex="0"` y operables con Enter/Espacio.

## 2025-05-16 — Feedback de carga y autocompletado en perfil
**Aprendizaje:** Los formularios de perfil de usuario a menudo se descuidan en accesibilidad. Añadir `autocomplete` semántico (`given-name`, `family-name`, `tel`, `bday`) mejora significativamente la experiencia en móvil. Además, proporcionar un estado de carga visual (`animate-spin`) en el botón de guardado previene clics duplicados y reduce la ansiedad del usuario durante la latencia de red.
**Acción:** Aplicar siempre `autocomplete` específico a campos de perfil y usar el icono `progress_activity` con `animate-spin` para botones de acción principal que disparen procesos asíncronos.

## 2025-05-16 — Solución a error de compilación TS4111 en Headers
**Aprendizaje:** En servicios que definen cabeceras como `Record<string, string>`, TypeScript (bajo configuraciones estrictas) lanza el error `TS4111` si se intenta acceder a propiedades con notación de punto (e.g., `headers.Authorization`).
**Acción:** Usar siempre notación de corchetes para cabeceras dinámicas (e.g., `headers["Authorization"] = ...`) para asegurar la compatibilidad con el compilador de Angular y evitar bloqueos en el build de producción.

## 2026-07-20 — Navegación y Foco Accesible en Listas de Selección de Cuenta
**Aprendizaje:** Programar un `.blur()` en el evento de cambio (`change`) de controles de tipo lista o radio-button interrumpe la navegación nativa por teclado y lectores de pantalla al desenfocar el elemento activo de manera abrupta. Además, desactivar los indicadores de foco predeterminados sin proveer una alternativa visible imposibilita el uso del teclado.
**Acción:** Evitar llamados manuales a `blur()` al seleccionar opciones en grupos interactivos. En su lugar, combinar `:focus-within` en envoltorios personalizados junto con bordes de selección mediante `box-shadow: inset` para proveer un feedback visual sobresaliente y sin desplazamiento de maquetación (layout shift).

## 2026-08-03 — Validación de botones de formulario en carga inicial
**Aprendizaje:** Utilizar comprobaciones condicionales complejas (como comprobar si el campo tiene errores de tipo específicos solo cuando ha sido tocado) para deshabilitar botones de envío permite que el botón se muestre habilitado al cargarse la página por primera vez con campos vacíos. Al interactuar con él, esto genera un cambio brusco y confuso de estado. Es fundamental deshabilitar el botón de forma coherente siempre que el formulario sea inválido en general, independientemente de si los campos han sido tocados.
**Acción:** Enlazar siempre la directiva `[disabled]` y clases de deshabilitado como `[class.btn-disabled]` directamente al estado de validez global del formulario (`form.invalid || loading`).
