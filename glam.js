document.addEventListener("DOMContentLoaded", () => {

  // FECHA DEL EVENTO
  const fechaEvento = new Date(INVITACION.fecha);

  // PANTALLA DE CARGA
  const loader = document.getElementById("pageLoader");

  window.addEventListener("load", () => {
    setTimeout(() => {
      loader?.classList.add("hidden");
    }, 700);
  });

  // RESPALDO POR SI LA PÁGINA YA TERMINÓ DE CARGAR
  if (document.readyState === "complete") {
    setTimeout(() => {
      loader?.classList.add("hidden");
    }, 700);
  }

  // ANIMACIONES AL DESPLAZARSE
  const elementosReveal = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {

    const observador = new IntersectionObserver((entradas) => {

      entradas.forEach((entrada) => {

        if (entrada.isIntersecting) {
          entrada.target.classList.add("visible");
          observador.unobserve(entrada.target);
        }

      });

    }, {
      threshold: 0.12
    });

    elementosReveal.forEach((elemento) => {
      observador.observe(elemento);
    });

  } else {

    elementosReveal.forEach((elemento) => {
      elemento.classList.add("visible");
    });

  }

  // LUCIÉRNAGAS Y PARTÍCULAS MÁGICAS
  function crearParticulas(contenedorSelector, cantidad) {

    const contenedor = document.querySelector(contenedorSelector);

    if (!contenedor) return;

    for (let i = 0; i < cantidad; i++) {

      const particula = document.createElement("span");

      particula.className = "firefly";

      const tamano = Math.random() * 3 + 2;
      const duracion = Math.random() * 7 + 6;
      const retraso = Math.random() * 8;

      particula.style.left = `${Math.random() * 100}%`;
      particula.style.top = `${Math.random() * 100}%`;

      particula.style.setProperty("--size", `${tamano}px`);
      particula.style.setProperty("--duration", `${duracion}s`);
      particula.style.setProperty("--delay", `${retraso}s`);

      contenedor.appendChild(particula);

    }

  }

  crearParticulas(".floating-particles", 28);
  crearParticulas(".firefly-layer", 20);
  crearParticulas(".footer-particles", 16);

  // CUENTA REGRESIVA
  function actualizarCuentaRegresiva() {

    const ahora = new Date();
    const diferencia = fechaEvento.getTime() - ahora.getTime();

    const countdown = document.getElementById("countdown");

    if (diferencia <= 0) {

      countdown.innerHTML = "<p>¡Llegó el gran día! ✨</p>";
      return;

    }

    const dias = Math.floor(
      diferencia / (1000 * 60 * 60 * 24)
    );

    const horas = Math.floor(
      (diferencia / (1000 * 60 * 60)) % 24
    );

    const minutos = Math.floor(
      (diferencia / (1000 * 60)) % 60
    );

    const segundos = Math.floor(
      (diferencia / 1000) % 60
    );

    document.getElementById("days").textContent =
      String(dias).padStart(2, "0");

    document.getElementById("hours").textContent =
      String(horas).padStart(2, "0");

    document.getElementById("minutes").textContent =
      String(minutos).padStart(2, "0");

    document.getElementById("seconds").textContent =
      String(segundos).padStart(2, "0");

  }

  actualizarCuentaRegresiva();

  setInterval(actualizarCuentaRegresiva, 1000);

  // AGREGAR AL CALENDARIO DE GOOGLE
  const calendarButton = document.getElementById("calendarButton");

  calendarButton.addEventListener("click", () => {

    const inicio = "20261205T200000Z";
    const fin = "20261205T230000Z";

    const titulo = encodeURIComponent("XV años de Mile");

    const detalles = encodeURIComponent(
      "Recepción de los XV años de Mile. " +
      "Salón de eventos Excélsior, Sopocachi, La Paz."
    );

    const ubicacion = encodeURIComponent(
      "Calle Capitán Ravelo N.º 2329, Sopocachi, La Paz, Bolivia"
    );

    const url =
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + titulo +
      "&dates=" + inicio + "/" + fin +
      "&details=" + detalles +
      "&location=" + ubicacion;

    window.open(url, "_blank", "noopener");

  });

  // MÚSICA
  const musicButton = document.getElementById("musicButton");
  const backgroundMusic = document.getElementById("backgroundMusic");

  backgroundMusic.volume = 0.45;

  musicButton.addEventListener("click", async () => {

    if (backgroundMusic.paused) {

      try {

        await backgroundMusic.play();

        musicButton.classList.add("playing");
        musicButton.textContent = "♫";
        musicButton.setAttribute("aria-label", "Pausar música");

      } catch (error) {

        console.error("No se pudo reproducir la música:", error);

      }

    } else {

      backgroundMusic.pause();

      musicButton.classList.remove("playing");
      musicButton.textContent = "♫";
      musicButton.setAttribute("aria-label", "Activar música");

    }

  });

  // FORMULARIO RSVP
  // Se conserva la lógica original.
  const rsvpForm = document.getElementById("rsvpForm");
  const formFeedback = document.getElementById("formFeedback");

  rsvpForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!rsvpForm.reportValidity()) {
      return;
    }

    const datos = {
      nombre: document.getElementById("nombre").value.trim(),
      asistencia: document.getElementById("asistencia").value,
      personas: document.getElementById("personas").value,
      mensaje: document.getElementById("mensaje").value.trim()
    };

    if (!INVITACION.googleAppsScriptURL) {

      formFeedback.textContent =
        "El formulario está preparado, pero falta conectar el servicio que recibirá las confirmaciones.";

      return;

    }

    const boton = rsvpForm.querySelector('button[type="submit"]');

    boton.disabled = true;
    boton.textContent = "ENVIANDO...";

    try {

      await fetch(INVITACION.googleAppsScriptURL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(datos)
      });

      formFeedback.textContent =
        "Solicitud enviada. Gracias por responder.";

      rsvpForm.reset();

    } catch (error) {

      console.error("Error al enviar RSVP:", error);

      formFeedback.textContent =
        "No se pudo enviar. Intenta nuevamente más tarde.";

    } finally {

      boton.disabled = false;
      boton.textContent = "CONFIRMAR ASISTENCIA";

    }

  });

});