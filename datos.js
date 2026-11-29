/*
  GLAM - CONFIGURACIÓN DE LA INVITACIÓN
  XV años de Mile

  DATOS_BODA se conserva como nombre de configuración
  para mantener la compatibilidad con el motor maestro GLAM.
*/

const DATOS_BODA = {
  nombres: {
    primero: "Mile",
    segundo: ""
  },

  quinceanera: "Mile",

  padres: {
    padre: "Fernando Pérez",
    madre: "Miriam Cayo"
  },

  fecha: "2026-12-05T16:00:00-04:00",
  fechaTexto: "Sábado 5 de diciembre de 2026",
  hora: "16:00",

  historia: `
    Hoy comienza una nueva etapa en mi vida. El tiempo ha tejido
    recuerdos entre risas, abrazos y sueños, y me ha traído hasta
    este momento, donde la niña que fui se despide suavemente para
    dar paso a la joven que empieza a soñar con el mañana.
  `,

  recepcion: {
    nombre: "Salón de eventos Excélsior",
    direccion: "Sopocachi, calle Capitán Ravelo N.º 2329",
    referencia: "Universidad Real",
    mapa: "https://www.google.com/maps/search/?api=1&query=Salon+de+eventos+Excelsior+Capitan+Ravelo+2329+La+Paz+Bolivia"
  },

  vestimenta: {
    titulo: "Formal - elegante",
    descripcion: "Se reserva la paleta de color verde para la quinceañera.",
    colores: [
      "#10291f",
      "#183d2c",
      "#286448",
      "#dce9d9"
    ]
  },

  mensajeFinal: "Te esperamos, será una noche llena de recuerdos inolvidables.",

  musica: "musica.mp3",

  /*
    Este es el endpoint compartido de GLAM.
    Se utiliza para consultar invitaciones, registrar RSVP
    y enviar fotografías.
  */
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycbyCNw7z1eAWgfhUT-tpO7wNErQLXyZu9VvUVTBEWJLMwX2FuUYr3NbWaJUphT7yjkkXvg/exec",

  codigoInvitacion: "MILE-XV-2026"
};