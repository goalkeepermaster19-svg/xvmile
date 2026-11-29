/* =====================================================
   GLAM - MOTOR DE INVITACIÓN
   XV AÑOS DE MILE

   No modifica el backend ni la estructura de GLAM.
   Utiliza DATOS_BODA.rsvpEndpoint como endpoint compartido.
===================================================== */

(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", iniciarInvitacion);

  const estado = {
    token: "",
    invitado: null,
    pasesAsignados: 0,
    fotosSeleccionadas: [],
    enviandoRSVP: false,
    enviandoFotos: false,
    galeriaTimer: null
  };

  const $ = (id) => document.getElementById(id);

  function iniciarInvitacion() {
    if (typeof DATOS_BODA === "undefined") {
      console.error("No se encontró DATOS_BODA.");
      return;
    }

    estado.token = new URLSearchParams(window.location.search).get("token") || "";

    configurarLoader();
    configurarAnimaciones();
    configurarParticulas();
    configurarCuentaRegresiva();
    configurarCalendario();
    configurarMusica();
    configurarRSVP();
    configurarFotografias();
    configurarVisor();

    validarInvitacion();
  }

  /* ===================================================
     UTILIDADES
  =================================================== */

  function endpointValido() {
    return typeof DATOS_BODA.rsvpEndpoint === "string" &&
      DATOS_BODA.rsvpEndpoint.startsWith("https://");
  }

  function mostrarMensaje(elemento, mensaje, tipo = "") {
    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.classList.remove("success", "error");

    if (tipo) {
      elemento.classList.add(tipo);
    }
  }

  function obtenerPrimerValor(objeto, nombres) {
    if (!objeto || typeof objeto !== "object") return undefined;

    for (const nombre of nombres) {
      if (
        Object.prototype.hasOwnProperty.call(objeto, nombre) &&
        objeto[nombre] !== undefined &&
        objeto[nombre] !== null
      ) {
        return objeto[nombre];
      }
    }

    return undefined;
  }

  function convertirNumero(valor) {
    const numero = Number(valor);

    return Number.isFinite(numero) && numero >= 0
      ? Math.floor(numero)
      : 0;
  }

  function normalizarRespuestaInvitado(respuesta) {
    /*
      Adaptador defensivo para nombres de propiedades.
      Los nombres exactos deben cotejarse con la respuesta
      real del backend GLAM antes de certificar la integración.
    */

    const datos = respuesta?.invitado || respuesta?.datos || respuesta;

    const nombre = obtenerPrimerValor(datos, [
      "nombre",
      "nombreInvitado",
      "invitado",
      "nombreCompleto"
    ]);

    const pases = obtenerPrimerValor(datos, [
      "pasesAsignados",
      "cantidadPases",
      "pases",
      "pasesAutorizados"
    ]);

    const estadoRespuesta = obtenerPrimerValor(respuesta, [
      "correcto",
      "success",
      "valido",
      "validado"
    ]);

    const valido = estadoRespuesta === true ||
      (typeof nombre === "string" && convertirNumero(pases) > 0);

    return {
      valido,
      nombre: typeof nombre === "string" ? nombre.trim() : "",
      pases: convertirNumero(pases),
      respuestaOriginal: respuesta
    };
  }

  /* ===================================================
     JSONP GLAM

     El callback se mantiene con el nombre requerido:
     glamInvitacionCallback
  =================================================== */

  function consultarGLAM(parametros) {
    return new Promise((resolve, reject) => {
      if (!endpointValido()) {
        reject(new Error("El endpoint GLAM no está configurado."));
        return;
      }

      const callbackNombre = "glamInvitacionCallback";
      const script = document.createElement("script");
      const url = new URL(DATOS_BODA.rsvpEndpoint);

      Object.entries(parametros).forEach(([clave, valor]) => {
        url.searchParams.set(clave, String(valor));
      });

      url.searchParams.set("callback", callbackNombre);

      let finalizado = false;

     const limpiar = () => {
  if (script.parentNode) {
    script.parentNode.removeChild(script);
  }

  try {
    delete window[callbackNombre];
  } catch (_) {
    window[callbackNombre] = undefined;
  }

  clearTimeout(temporizador);
};

      const temporizador = setTimeout(() => {
        if (finalizado) return;

        finalizado = true;
        limpiar();
        reject(new Error("No se recibió respuesta del servidor GLAM."));
      }, 15000);

      window[callbackNombre] = (respuesta) => {
        if (finalizado) return;

        finalizado = true;
        limpiar();
        resolve(respuesta);
      };

      script.onerror = () => {
        if (finalizado) return;

        finalizado = true;
        limpiar();
        reject(new Error("No se pudo consultar el servidor GLAM."));
      };

      script.src = url.toString();
      document.head.appendChild(script);
    });
  }

  /* ===================================================
     VALIDACIÓN DE INVITACIÓN
  =================================================== */

  async function validarInvitacion() {
    const estadoInvitado = $("datosAsistencia");
    const campoNombre = $("nombreInvitado");
    const campoPases = $("cantidadPases");
    const botonEnviar = $("formularioRSVP")?.querySelector(
      'button[type="submit"]'
    );

    if (!estado.token) {
      mostrarMensaje(
        estadoInvitado,
        "Para consultar tu invitación debes ingresar mediante el enlace personal que recibiste.",
        "error"
      );

      bloquearFormulario();
      return;
    }

    if (!endpointValido()) {
      mostrarMensaje(
        estadoInvitado,
        "No se encuentra configurado el servicio de invitaciones.",
        "error"
      );

      bloquearFormulario();
      return;
    }

    mostrarMensaje(estadoInvitado, "Validando tu invitación...");

    try {
      const respuesta = await consultarGLAM({
        token: estado.token
      });

      const invitado = normalizarRespuestaInvitado(respuesta);

      if (!invitado.valido || !invitado.nombre || invitado.pases < 1) {
        mostrarMensaje(
          estadoInvitado,
          "No fue posible validar esta invitación. Verifica el enlace o comunícate con los organizadores.",
          "error"
        );

        bloquearFormulario();
        return;
      }

      estado.invitado = invitado;
      estado.pasesAsignados = invitado.pases;

      if (campoNombre) {
        campoNombre.value = invitado.nombre;
        campoNombre.readOnly = true;
      }

      if ($("pasesAsignadosTexto")) {
        $("pasesAsignadosTexto").textContent =
          `Esta invitación tiene ${invitado.pases} pase(s) asignado(s).`;
      }

      llenarOpcionesPases(invitado.pases);

      mostrarMensaje(
        estadoInvitado,
        `¡Bienvenido/a, ${invitado.nombre}! Tu invitación ha sido validada.`,
        "success"
      );

      if (campoPases) campoPases.disabled = false;
      if (botonEnviar) botonEnviar.disabled = false;

      configurarCambioAsistencia();

      consultarGaleria();

      estado.galeriaTimer = setInterval(
        consultarGaleria,
        30000
      );

    } catch (error) {
      console.error("Error validando invitación:", error);

      mostrarMensaje(
        estadoInvitado,
        "No pudimos conectar con el servicio de invitaciones. Intenta nuevamente.",
        "error"
      );

      bloquearFormulario();
    }
  }

  function bloquearFormulario() {
    const formulario = $("formularioRSVP");

    if (!formulario) return;

    formulario.querySelectorAll("input, select, textarea, button")
      .forEach((control) => {
        control.disabled = true;
      });
  }

  function llenarOpcionesPases(maximo) {
    const select = $("cantidadPases");

    if (!select) return;

    select.innerHTML = "";

    const inicial = document.createElement("option");
    inicial.value = "";
    inicial.textContent = "Selecciona la cantidad";
    select.appendChild(inicial);

    for (let i = 1; i <= maximo; i++) {
      const opcion = document.createElement("option");

      opcion.value = String(i);
      opcion.textContent = i === 1
        ? "1 persona"
        : `${i} personas`;

      select.appendChild(opcion);
    }

    select.disabled = false;
  }

  function configurarCambioAsistencia() {
    const asistencia = $("asistencia");
    const cantidad = $("cantidadPases");
    const acompanantes = $("acompanantes");

    if (!asistencia || !cantidad) return;

    asistencia.addEventListener("change", () => {
      const asistira = asistencia.value === "SI";

      cantidad.disabled = !asistira;
      cantidad.required = asistira;

      if (acompanantes) {
        acompanantes.disabled = !asistira;
      }

      if (!asistira) {
        cantidad.value = "";
        if (acompanantes) acompanantes.value = "";
      }
    });
  }

  /* ===================================================
     ENVÍO RSVP
  =================================================== */

  function configurarRSVP() {
    const formulario = $("formularioRSVP");

    if (!formulario) return;

    formulario.addEventListener("submit", enviarRSVP);
  }

  async function enviarRSVP(evento) {
    evento.preventDefault();

    if (estado.enviandoRSVP) return;

    const formulario = $("formularioRSVP");
    const mensaje = $("mensajeRSVP");
    const boton = formulario?.querySelector('button[type="submit"]');

    if (!estado.invitado || !estado.token) {
      mostrarMensaje(
        mensaje,
        "Primero debes validar tu invitación.",
        "error"
      );
      return;
    }

    const asistencia = $("asistencia")?.value;
    const cantidadSeleccionada = $("cantidadPases")?.value;
    const acompanantes = $("acompanantes")?.value.trim() || "";

    if (!["SI", "NO"].includes(asistencia)) {
      mostrarMensaje(mensaje, "Selecciona si asistirás.", "error");
      return;
    }

    let cantidad = 0;

    if (asistencia === "SI") {
      cantidad = convertirNumero(cantidadSeleccionada);

      if (cantidad < 1 || cantidad > estado.pasesAsignados) {
        mostrarMensaje(
          mensaje,
          "La cantidad seleccionada supera los pases autorizados.",
          "error"
        );
        return;
      }
    }

    const datos = {
      token: estado.token,
      asistencia,
      cantidadPases: cantidad,
      acompanantes
    };

    estado.enviandoRSVP = true;

    if (boton) {
      boton.disabled = true;
      boton.textContent = "ENVIANDO...";
    }

    mostrarMensaje(mensaje, "Enviando tu solicitud...");

    try {
      await fetch(DATOS_BODA.rsvpEndpoint, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(datos)
      });

      /*
        En modo no-cors el navegador no permite leer la respuesta.
        Por eso este mensaje NO afirma que el backend haya registrado
        y verificado la confirmación.
      */

      mostrarMensaje(
        mensaje,
        "Solicitud enviada. La confirmación quedará sujeta a la verificación del registro.",
        "success"
      );

    } catch (error) {
      console.error("Error enviando RSVP:", error);

      mostrarMensaje(
        mensaje,
        "No se pudo enviar la solicitud. Intenta nuevamente.",
        "error"
      );

    } finally {
      estado.enviandoRSVP = false;

      if (boton) {
        boton.disabled = false;
        boton.textContent = "ENVIAR CONFIRMACIÓN";
      }
    }
  }

  /* ===================================================
     FOTOGRAFÍAS
  =================================================== */

  function configurarFotografias() {
    const selector = $("seleccionarFotos");
    const boton = $("botonEnviarFotos");

    if (!selector || !boton) return;

    selector.addEventListener("change", prepararVistaPrevia);
    boton.addEventListener("click", enviarFotografias);
  }

  function prepararVistaPrevia() {
    const selector = $("seleccionarFotos");
    const contenedor = $("vistaPreviaFotos");
    const boton = $("botonEnviarFotos");

    if (!selector || !contenedor || !boton) return;

    estado.fotosSeleccionadas = Array.from(selector.files || [])
      .filter((archivo) => archivo.type.startsWith("image/"));

    contenedor.innerHTML = "";

    estado.fotosSeleccionadas.forEach((archivo) => {
      const imagen = document.createElement("img");
      const tarjeta = document.createElement("div");

      tarjeta.className = "photo-preview-item";
      imagen.alt = "Vista previa de fotografía";
      imagen.src = URL.createObjectURL(archivo);

      tarjeta.appendChild(imagen);
      contenedor.appendChild(tarjeta);
    });

    boton.disabled = estado.fotosSeleccionadas.length === 0;

    mostrarMensaje(
      $("mensajeFotos"),
      estado.fotosSeleccionadas.length
        ? `${estado.fotosSeleccionadas.length} fotografía(s) seleccionada(s).`
        : "Selecciona al menos una fotografía."
    );
  }

  async function comprimirImagen(archivo) {
    const imagen = await cargarImagen(archivo);

    const maximo = 1600;
    const escala = Math.min(
      1,
      maximo / Math.max(imagen.width, imagen.height)
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(imagen.width * escala));
    canvas.height = Math.max(1, Math.round(imagen.height * escala));

    const contexto = canvas.getContext("2d");

    contexto.fillStyle = "#ffffff";
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);

    let calidad = 0.75;
    let blob = await canvasABlob(canvas, calidad);

    while (blob.size > 4.5 * 1024 * 1024 && calidad > 0.4) {
      calidad -= 0.1;
      blob = await canvasABlob(canvas, calidad);
    }

    if (blob.size > 6.5 * 1024 * 1024) {
      throw new Error("La fotografía es demasiado pesada.");
    }

    return blob;
  }

  function cargarImagen(archivo) {
    return new Promise((resolve, reject) => {
      const imagen = new Image();
      const url = URL.createObjectURL(archivo);

      imagen.onload = () => {
        URL.revokeObjectURL(url);
        resolve(imagen);
      };

      imagen.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("No se pudo leer una fotografía."));
      };

      imagen.src = url;
    });
  }

  function canvasABlob(canvas, calidad) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("No se pudo comprimir la fotografía."));
        },
        "image/jpeg",
        calidad
      );
    });
  }

  function blobABase64(blob) {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();

      lector.onload = () => {
        const resultado = String(lector.result);
        resolve(resultado.split(",")[1]);
      };

      lector.onerror = () => reject(
        new Error("No se pudo preparar la fotografía.")
      );

      lector.readAsDataURL(blob);
    });
  }

  async function enviarFotografias() {
    if (estado.enviandoFotos) return;

    const mensaje = $("mensajeFotos");
    const boton = $("botonEnviarFotos");

    if (!estado.token || !estado.invitado) {
      mostrarMensaje(
        mensaje,
        "Debes ingresar mediante tu invitación personal para enviar fotografías.",
        "error"
      );
      return;
    }

    if (!estado.fotosSeleccionadas.length) {
      mostrarMensaje(
        mensaje,
        "Selecciona al menos una fotografía.",
        "error"
      );
      return;
    }

    estado.enviandoFotos = true;

    if (boton) {
      boton.disabled = true;
      boton.textContent = "PREPARANDO...";
    }

    let enviadas = 0;
    let errores = 0;

    try {
      for (const archivo of estado.fotosSeleccionadas) {
        try {
          const comprimida = await comprimirImagen(archivo);
          const base64 = await blobABase64(comprimida);

          const payload = {
            tipo: "subir_foto",
            token: estado.token,
            nombreArchivo: archivo.name.replace(/\.[^.]+$/, "") + ".jpg",
            tipoMime: "image/jpeg",
            base64
          };

          await fetch(DATOS_BODA.rsvpEndpoint, {
            method: "POST",
            mode: "no-cors",
            headers: {
              "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify(payload)
          });

          enviadas++;

        } catch (error) {
          console.error("Error preparando fotografía:", error);
          errores++;
        }
      }

      if (enviadas > 0 && errores === 0) {
        mostrarMensaje(
          mensaje,
          `${enviadas} fotografía(s) enviada(s) para revisión. La carga debe verificarse en GLAM.`,
          "success"
        );
      } else if (enviadas > 0) {
        mostrarMensaje(
          mensaje,
          `${enviadas} fotografía(s) enviadas para revisión; ${errores} no pudieron prepararse o enviarse.`,
          "error"
        );
      } else {
        mostrarMensaje(
          mensaje,
          "No se pudieron preparar las fotografías. Intenta nuevamente.",
          "error"
        );
      }

      if (enviadas > 0) {
        estado.fotosSeleccionadas = [];
        $("seleccionarFotos").value = "";
        $("vistaPreviaFotos").innerHTML = "";
      }

    } finally {
      estado.enviandoFotos = false;

      if (boton) {
        boton.disabled = false;
        boton.textContent = "ENVIAR FOTOGRAFÍAS";
      }
    }
  }

  /* ===================================================
     GALERÍA PÚBLICA
  =================================================== */

  async function consultarGaleria() {
    if (!estado.token || !endpointValido()) return;

    const contenedor = $("galeriaPublicaGLAM");
    if (!contenedor) return;

    try {
      const respuesta = await consultarGLAM({
        galeria: 1,
        token: estado.token
      });

      const fotografias = Array.isArray(respuesta?.fotografias)
        ? respuesta.fotografias
        : [];

      /*
        Se muestran únicamente las fotos que tengan:
        - correcto === true
        - aprobación explícita del backend.

        No se publican fotos solo por existir en la respuesta.
      */

      const aprobadas = fotografias.filter((foto) => {
        const aprobada =
          foto.aprobada === true ||
          foto.aprobado === true ||
          foto.estado === "APROBADA";

        return foto.correcto === true && aprobada;
      });

      dibujarGaleria(aprobadas);

    } catch (error) {
      console.warn("No se pudo actualizar la galería:", error);
    }
  }

  function dibujarGaleria(fotografias) {
    const contenedor = $("galeriaPublicaGLAM");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (!fotografias.length) {
      const mensaje = document.createElement("p");

      mensaje.textContent =
        "Las fotografías aprobadas aparecerán aquí.";

      contenedor.appendChild(mensaje);
      return;
    }

    fotografias.forEach((foto) => {
      if (!foto.base64 || !foto.tipoMime) return;

      const boton = document.createElement("button");
      const imagen = document.createElement("img");

      boton.type = "button";
      boton.className = "gallery-photo";

      imagen.src = `data:${foto.tipoMime};base64,${foto.base64}`;
      imagen.alt = foto.nombre || "Recuerdo de la celebración";
      imagen.loading = "lazy";

      boton.appendChild(imagen);

      boton.addEventListener("click", () => {
        abrirVisor(imagen.src, imagen.alt);
      });

      contenedor.appendChild(boton);
    });
  }

  /* ===================================================
     VISOR
  =================================================== */

  function configurarVisor() {
    $("cerrarVisor")?.addEventListener("click", cerrarVisor);

    $("visorFotos")?.addEventListener("click", (evento) => {
      if (evento.target.id === "visorFotos") {
        cerrarVisor();
      }
    });

    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape") {
        cerrarVisor();
      }
    });
  }

  function abrirVisor(src, alt) {
    const visor = $("visorFotos");
    const imagen = $("imagenAmpliada");

    if (!visor || !imagen) return;

    imagen.src = src;
    imagen.alt = alt || "Fotografía ampliada";
    visor.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function cerrarVisor() {
    const visor = $("visorFotos");
    const imagen = $("imagenAmpliada");

    if (!visor) return;

    visor.hidden = true;

    if (imagen) {
      imagen.src = "";
    }

    document.body.style.overflow = "";
  }

  /* ===================================================
     PANTALLA DE CARGA
  =================================================== */

  function configurarLoader() {
    const loader = $("pageLoader");
    if (!loader) return;

    const ocultar = () => {
      setTimeout(() => {
        loader.classList.add("hidden");
      }, 700);
    };

    window.addEventListener("load", ocultar, { once: true });

    if (document.readyState === "complete") {
      ocultar();
    }
  }

  /* ===================================================
     ANIMACIONES AL DESPLAZARSE
  =================================================== */

  function configurarAnimaciones() {
    const elementos = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elementos.forEach((elemento) => {
        elemento.classList.add("visible");
      });
      return;
    }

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

    elementos.forEach((elemento) => {
      observador.observe(elemento);
    });
  }

  /* ===================================================
     PARTÍCULAS Y LUCIÉRNAGAS
  =================================================== */

  function configurarParticulas() {
    function crearParticulas(selector, cantidad) {
      const contenedor = document.querySelector(selector);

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
  }

  /* ===================================================
     CUENTA REGRESIVA
  =================================================== */

  function configurarCuentaRegresiva() {
    const fechaEvento = new Date(DATOS_BODA.fecha);
    const countdown = $("countdown");

    if (!countdown || Number.isNaN(fechaEvento.getTime())) {
      console.error("La fecha del evento no es válida.");
      return;
    }

    function actualizar() {
      const diferencia = fechaEvento.getTime() - Date.now();

      if (diferencia <= 0) {
        countdown.innerHTML = "<p>¡Llegó el gran día! ✨</p>";
        return;
      }

      const dias = Math.floor(diferencia / 86400000);
      const horas = Math.floor((diferencia / 3600000) % 24);
      const minutos = Math.floor((diferencia / 60000) % 60);
      const segundos = Math.floor((diferencia / 1000) % 60);

      $("days").textContent = String(dias).padStart(2, "0");
      $("hours").textContent = String(horas).padStart(2, "0");
      $("minutes").textContent = String(minutos).padStart(2, "0");
      $("seconds").textContent = String(segundos).padStart(2, "0");
    }

    actualizar();
    setInterval(actualizar, 1000);
  }

  /* ===================================================
     GOOGLE CALENDAR
  =================================================== */

  function configurarCalendario() {
    const boton = $("calendarButton");
    if (!boton) return;

    boton.addEventListener("click", () => {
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

      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  /* ===================================================
     MÚSICA
  =================================================== */

  function configurarMusica() {
    const boton = $("musicButton");
    const audio = $("backgroundMusic");

    if (!boton || !audio) return;

    audio.volume = 0.45;

    boton.addEventListener("click", async () => {
      if (audio.paused) {
        try {
          await audio.play();

          boton.classList.add("playing");
          boton.setAttribute("aria-label", "Pausar música");

        } catch (error) {
          console.error("No se pudo reproducir la música:", error);
        }

      } else {
        audio.pause();

        boton.classList.remove("playing");
        boton.setAttribute("aria-label", "Activar música");
      }
    });
  }

})();