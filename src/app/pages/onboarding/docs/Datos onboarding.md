1. Definición de Paso_Onboarding (Pueden variar según lógica de negocio que manejará el back o el front)

Paso Bienvenida

•  orden: 100
•  referencia: WELCOME
•  nombre: "Bienvenida"
•  es_requerido: false (no aporta respuesta)
•  metadata: {
    "title": "Bienvenido",
    "subtitle": "Tu espacio seguro, tu oasis de paz. Aquí encontrarás herramientas personalizadas para cuidar tu bienestar mental y emocional.",
    "subtitle_2": "Te acompañaremos en este viaje hacia una versión más equilibrada de ti mismo/a.",
    "next_button_text": "Continuar"
}



Paso Nombre

•  orden: 200
•  referencia: INPUT_NAME
•  es_requerido: true
•  metadata: {
    "title": "¡Empecemos!",
    "subtitle": "Para personalizar tu experiencia, nos gustaría conocerte mejor",
    "placeholder": "Escribe tu nombre",
    "input_label": "¿Cómo te llamas?",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior",
    "regex": "^[A-Za-zÁÉÍÓÚÑáéíóúñ\\s]{2,50}$"
}
•  Reglas de HU:
    ◦  El nombre se guarda en Dato_Paso.valor_texto.
    ◦  El nombre luego irá a la tabla User.name.

Paso Estado emocional

•  orden: 300
•  referencia: SINGLE_SELECT
•  es_requerido: true
•  metadata: {
    "title": "¿Cómo te sientes, $name?",
    "subtitle": "Tu respuesta nos ayudará a ofrecerte el mejor contenido",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
}
•  Opciones se definen en Opcion (ver sección 2).
•  Reglas:
    ◦  Debe permitir seleccionar un solo estado emocional.


Paso Objetivo(s) del usuario

•  orden: 400
•  referencia: MULTI_SELECT
•  es_requerido: true
•  metadata: {
    "title": "¿Qué objetivo te gustaría lograr?",
    "subtitle": "Puedes seleccionar múltiples opciones",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
}
•  Opciones se definen en Opcion (ver sección 2).
•  Reglas:
    ◦  Debe permitir seleccionar uno o varios objetivos.
    ◦  Primer interés, el backend al guardar la respuesta:
            ▪  Ordena los Dato_Paso según el orden en el array recibido
            ▪  Toma el primero y de aquí tomará el recurso a enviar por correo y el comentario a mostrar en el front.



Paso Mensaje adaptado según selección (no tiene orden, porque va a ir después del paso de selección que tenga un comentario en el Programa)

•  referencia: INFO_SELECT
•  es_requerido: false
•  metadata: {
    "title": "No estás solo/a en este camino",
    "card_text": "$comment",
    "subtitle": "Cada respiración consciente es un paso hacia la paz interior que mereces.",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
}
•  Reglas:
    ◦  El backend puede devolver en el payload del onboarding un texto ya resuelto para este paso, en base al Programa/objetivo principal. Se mostrará siempre el mensaje del primero que esté seleccionado, es decir, el primero del array.



Paso Momento del día preferido

•  orden: 500
•  referencia: SINGLE_SELECT
•  metadata: {
    "title": "¿En qué momento del día prefieres trabajar en ti?",
    "subtitle": "Para estar contigo en tu mejor hora",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
}
•  es_requerido: true
•  Opciones se definen en Opcion (ver sección 2).



Paso Tiempo disponible

•  orden: 600
•  referencia: SINGLE_SELECT
•  metadata: {
    "title": "¿Cuánto tiempo tienes disponible al día?",
    "subtitle": "Sabemos que cada minuto cuenta, elige lo que mejor se adapte a ti",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
}
•  es_requerido: true
•  Opciones se definen en Opcion (ver sección 2).



Paso Estamos preparando algo especial para ti

•  orden: 700
•  referencia: INFO
•  metadata: {
    "title": "$name, estamos preparando algo especial para ti",
    "card_title": "Tu bienestar merece la mejor atención.",
    "card_text": "\"Cada momento de calma que cultivas hoy, florece en paz mañana\"",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
}
•  es_requerido: false


Paso Estamos preparando algo especial para ti + Email (Caso correo registrado que permite actualización)

•  orden: 800
•  referencia: INFO_INPUT_EMAIL
•  metadata: {
    "title": "$name, estamos preparando algo especial para ti",
    "card_title": "Hemos creado una guía personalizada que transformará tu día a día.",
    "card_input_label": "Te lo enviaremos al siguiente correo:",
    "card_input_placeholder": "tu@email.com",
    "card_input_helper": "Puedes cambiar la dirección de correo",
    "regex": "/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/",
    "next_button_text": "Continuar",
    "previous_button_text": "Anterior"
}
•  es_requerido: false


Paso Email (Caso correo no registrado)

•  orden: 900
•  referencia: INPUT_EMAIL
•  metadata: {
    "title": "Lo que sientes importa",
    "subtitle": "Hemos preparado una guía personalizada para ti, completamente gratis. Déjanos tu correo y la recibirás en segundos.",
    "subtitle_2": "Entendemos lo que sientes. El estrés puede ser abrumador, pero has dado el primer paso hacia tu bienestar.",
    "input_label": "Correo electrónico",
    "input_placeholder": "tu@email.com",
    "regex": "/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/",
    "next_button_text": "Comenzar mi camino",
    "previous_button_text": "Anterior"
}
•  es_pregunta_final: true
•  es_requerido: true
•  Reglas de HU:
    ◦  El correo se guarda en Dato_Paso.valor_texto.
    ◦  El correo luego irá a la tabla User.email.
    ◦  No volver atrás (no es de este paso en específico, es el que tenga es_pregunta_final):
        ▪  Este es el paso límite (es_pregunta_final: true), si hay Respuesta para este paso, el Backend debe rechazar updates de pasos anteriores.
    ◦  El envío de correo con la guía se dispara:
        ▪  Cuando el usuario de click al botón de siguiente (como es es_pregunta_final), y se envíe el correo al back para registrarlo como usuario.

Paso Confirmación final + CTA prueba gratis

•  orden: 1000
•  referencia: CONCLUSION
•  es_requerido: false
•  metadata: {
    "title": "¡Revisa tu correo!",
    "subtitle": "Perfecto, Fabiana. Hemos enviado una guía personalizada a",
    "subtitle": "$email",
    "card_title_try_and_buy": "Tenemos un regalo especial para ti",
    "card_text_try_and_buy": "Disfruta de TODO el contenido de Soy Zen completamente gratis por 5 días.",
    "button_try_and_buy": "Comenzar mi prueba gratis",
    "button_home_try_and_buy": "Por ahora no, gracias.",
    "button_home": "Ir a inicio"
}


2. Opciones (Opcion) por paso

Paso Estado emocional

•  Estresado/a
•  Ansioso/a
•  Cansado/a
•  Motivado/a
•  Tranquilo/a



Paso Objetivo(s) del usuario

•  Relajarme con yoga
    ◦  comentario programa: "El yoga reduce los síntomas de ansiedad y depresión en torno al 40%, solo o como tratamiento complementario, sin efectos adversos relevantes."
    ◦  url_recurso programa: "" (aún no se han subido los recursos)
•  Mejorar mi estado de ánimo
    ◦  comentario programa: "En estudios aplicados a más de 2600 personas, se determinó que la práctica de mindfulness reduce claramente el estrés y la ansiedad, manteniendo sus beneficios por meses"
    ◦  url_recurso programa: "" (aún no se han subido los recursos)
•  Dormir mejor
    ◦  comentario programa: "Según diversos estudios, la meditación y el mindfulness mejoran la calidad del sueño de forma indirecta al reducir el estrés y la activación mental, y facilitar la adaptación al momento de dormir."
    ◦  url_recurso programa: "" (aún no se han subido los recursos)
•  Recibir orientación psicológica
    ◦  comentario programa: "Hablar de lo que sientes reduce la ansiedad y aumenta la claridad emocional,, estamos contigo."
    ◦  url_recurso programa: "" (aún no se han subido los recursos)  
•  Inspiración espiritual (horóscopo/ taróscopo)
    ◦  comentario programa: "Conectar con tu energía interior te ayuda a tomar decisiones con más confianza. La intuición también es una forma de sabiduría."
    ◦  url_recurso programa: "" (aún no se han subido los recursos)  

El “primer interés” será:

•  El primer Dato_Paso ordenado por:
    ◦  el orden de opciones seleccionadas en el request (del array)
•  Y desde ahí tomamos su fk_programa para:
    ◦  Comentario de paso INFO_SELECT.
    ◦  Envío de la guía.



Paso Momento del día preferido

•  Mañana
•  Tarde
•  Noche



Paso Momento del día preferido

•  5 minutos
•  10 minutos
•  20 minutos +