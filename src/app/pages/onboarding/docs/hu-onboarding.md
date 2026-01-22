### **Descripción:**

Como usuario (invitado, registrado o suscrito) quiero vivir una experiencia guiada y personalizada de onboarding para qué Soy Zen conozca mis intereses, emociones y objetivos de bienestar, y así recibir contenido y guías adaptadas a mí.

### **Criterios de Aceptación **

1. **Visualización de onboarding. **
   * Al hacer click en Comenzar mi camino se debe dar inicio al onboarding para conocer los intereses del usuario.
2. **Flujo del Onboarding**
   * Pantalla 1: Bienvenida con texto introductorio.
   * Pantalla 2: Solicitud del nombre (input validado). En caso de ser registrado o suscrito que cuente con el nombre en el sistema no se solicitará y se continuará con el nombre que se cuenta en el perfil.
   * Pantalla 3: Estado emocional (selección simple).
   * Pantalla 4: Objetivo(s) del usuario (selección múltiple).
   * Pantalla 5: Mensaje adaptado según el objetivo elegido.  **﻿**[Google Doc**Google Drive File**](https://docs.google.com/document/d/1ZcI5Y7nudOx0oTslHGgWTNflQGNGeVQnrN4cwVbq9gw/edit?tab=t.0)﻿
     * Si selecciona más de un objetivo, se mostrará el mensaje del primer objetivo.
   * Pantalla 6: Momento del día preferido (selección simple).
   * Pantalla 7: Tiempo disponible (selección simple).
   * Pantalla 8: “Estamos preparando algo especial para ti”
     * En caso de ser usuario registrado o suscrito con correo en su perfil, se mostrará el correo electrónico asociado, si el usuario quiera cambiarlo se actualizará el correo en el perfil con el introducido. Se debe validar que el formato de correo electrónico sea válido.
   * Pantalla 9**:** Solicitud de correo electrónico (input validado).
     * Esta pantalla solo se mostrara si el usuario es invitado o si no se encuentra ningún correo electrónico asociado al usuario.
     * Al hacer click en Comenzar mi camino se debe realizar el envío de correo electrónico con la guía personalizada correspondiente, la guía que se envia es de acuerdo al primer interés seleccionado (ej: relajarme con yoga, mejorar mi estado de ánimo, Dormir mejor, etc).
   * Pantalla 10: Confirmación final:
     * En caso de no ser un usuario suscrito:
       * Botón **“Comenzar mi prueba gratis”** → redirige a **﻿**[![icon](https://www.google.com/s2/favicons?domain=soyzen.com&sz=64)Soyzen**Ejercicios para el bienestar cuerpo y mente | SoyZen**](https://soyzen.com/auth/free-trial)﻿
       * Botón **“Por ahora no, gracias.”** → redirige a **﻿**[![icon](https://www.google.com/s2/favicons?domain=soyzen.com&sz=64)Soyzen**Ejercicios para el bienestar cuerpo y mente | SoyZen**](https://soyzen.com/)﻿
     * En caso de ser un usuario suscrito no se mostrará la invitación al período de prueba gratis y al hacer click en Ir al inicio se redirigirá al home. **﻿**[Design File**Figma File**](https://www.figma.com/design/JYrRGSyCcyWefEODubJWUi/SoyZen-2.0?node-id=20835-3739&t=xGJOWpaHK8x94XXw-4)﻿
3. **Validación de Navegación**
   * El usuario puede retroceder y modificar respuestas hasta la pantalla donde se solicita el correo electrónico.
   * Luego de ingresar el correo, no podrá volver atrás.
   * Si el usuario abandona el onboarding, su progreso se guarda y podrá retomarlo donde lo dejó.
4. **Reglas de Negocio**
   * Se debe guardar el progreso de cada usuario en tiempo real.
   * Los datos recolectados deben actualizar el perfil del usuario en la base de datos suministrados.

#### Prototipo

**﻿**[Design File**Figma File**](https://www.figma.com/design/JYrRGSyCcyWefEODubJWUi/SoyZen-2.0?node-id=20789-11823&t=xBj8JToBPH5tchJl-4)﻿
