// =========================================================
// Lógica del muro para usuarios anónimos y psicólogos
// =========================================================

const usuarioActual = Sesion.exigirRol(["anonimo", "psicologo"]);
if (usuarioActual) iniciarMuro(usuarioActual);

function iniciarMuro(usuario) {
  // --- Cabecera ---
  document.getElementById("chip-rol").outerHTML = `<span class="chip-rol chip-rol--${usuario.rol}">${ETIQUETAS_ROL[usuario.rol]}</span>`;
  document.getElementById("nombre-publico").textContent = usuario.nombrePublico;
  document.getElementById("boton-salir").addEventListener("click", () => Sesion.cerrar());

  if (usuario.estado === "sancionado") {
    const banner = document.getElementById("banner-sancion");
    banner.classList.remove("oculto");
    document.getElementById("motivo-sancion").textContent = usuario.sancion?.motivo || "Sin motivo especificado";
    document.getElementById("form-publicar").querySelector("button[type=submit]").disabled = true;
  }

  // --- Pestañas Comunidad / Mis publicaciones ---
  const botonesVista = document.querySelectorAll("[data-vista]");
  const vistaOtras = document.getElementById("vista-otras");
  const vistaMias = document.getElementById("vista-mias");

  botonesVista.forEach((boton) => {
    boton.addEventListener("click", () => {
      botonesVista.forEach((b) => b.classList.remove("activa"));
      boton.classList.add("activa");
      const esOtras = boton.dataset.vista === "otras";
      vistaOtras.classList.toggle("oculto", !esOtras);
      vistaMias.classList.toggle("oculto", esOtras);
      if (esOtras) cargarPublicaciones("otras"); else cargarPublicaciones("mias");
    });
  });

  // --- Formulario para publicar ---
  document.getElementById("form-publicar").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const mensaje = document.getElementById("publicar-mensaje");
    mensaje.innerHTML = "";
    const contenido = document.getElementById("publicar-contenido").value.trim();
    const tema = document.getElementById("publicar-tema").value;

    try {
      await llamarApi("/api/publicaciones", {
        method: "POST",
        body: JSON.stringify({ contenido, tema }),
      });
      document.getElementById("publicar-contenido").value = "";
      mensaje.innerHTML = `<div class="mensaje-alerta mensaje-alerta--exito">Tu publicación fue compartida.</div>`;
      cargarPublicaciones("mias");
      cargarPublicaciones("otras");
    } catch (error) {
      mensaje.innerHTML = `<div class="mensaje-alerta mensaje-alerta--error">${escaparHtml(error.message)}</div>`;
    }
  });

  cargarPublicaciones("otras");
}

async function cargarPublicaciones(contexto) {
  const contenedor = document.getElementById(contexto === "otras" ? "vista-otras" : "vista-mias");
  try {
    const publicaciones = await llamarApi(`/api/publicaciones/${contexto}`);
    contenedor.innerHTML = "";

    if (publicaciones.length === 0) {
      contenedor.innerHTML = `<div class="vacio-estado">
        <strong>${contexto === "otras" ? "Aún no hay publicaciones de la comunidad" : "Todavía no has publicado nada"}</strong>
        <span>${contexto === "otras" ? "Vuelve pronto, este espacio se va llenando de historias." : "Cuando compartas algo, aparecerá aquí."}</span>
      </div>`;
      return;
    }

    publicaciones.forEach((publicacion) => {
      contenedor.appendChild(crearTarjetaPublicacion(publicacion, contexto));
    });
  } catch (error) {
    contenedor.innerHTML = `<div class="mensaje-alerta mensaje-alerta--error">${escaparHtml(error.message)}</div>`;
  }
}

function crearTarjetaPublicacion(publicacion, contexto) {
  const plantilla = document.getElementById("plantilla-publicacion");
  const nodo = plantilla.content.cloneNode(true);
  const tarjeta = nodo.querySelector(".tarjeta-publicacion");
  tarjeta.dataset.id = publicacion._id;

  tarjeta.querySelector(".chip-rol").outerHTML = `<span class="chip-rol chip-rol--${publicacion.rolAutor}">${ETIQUETAS_ROL[publicacion.rolAutor]}</span>`;
  tarjeta.querySelector(".nombre-autor").textContent = publicacion.nombreMostrado;
  tarjeta.querySelector(".chip-tema").textContent = publicacion.tema;
  tarjeta.querySelector(".fecha").textContent = formatearFecha(publicacion.fecha);
  tarjeta.querySelector(".contenido-publicacion").textContent = publicacion.contenido;
  tarjeta.querySelector(".contador-comentarios").textContent = publicacion.totalComentarios || 0;

  // --- Reacciones ---
  const grupoReacciones = tarjeta.querySelector(".grupo-reacciones");
  const miReaccion = (publicacion.reacciones || []).find((r) => r.usuario === usuarioActual.id);
  Object.entries(ETIQUETAS_REACCION).forEach(([tipo, etiqueta]) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-reaccion" + (miReaccion && miReaccion.tipo === tipo ? " activa" : "");
    const conteo = (publicacion.conteoReacciones && publicacion.conteoReacciones[tipo]) || 0;
    boton.innerHTML = `${etiqueta} <span>${conteo > 0 ? `· ${conteo}` : ""}</span>`;
    boton.addEventListener("click", () => reaccionar(publicacion._id, tipo, contexto));
    grupoReacciones.appendChild(boton);
  });

  // --- Eliminar publicación (solo en "mis publicaciones") ---
  const botonEliminarPub = tarjeta.querySelector(".boton-eliminar-publicacion");
  if (contexto === "mias") {
    botonEliminarPub.classList.remove("oculto");
    botonEliminarPub.addEventListener("click", () => eliminarPublicacion(publicacion._id));
  }

  // --- Ver / cargar comentarios ---
  const bloqueComentarios = tarjeta.querySelector(".bloque-comentarios");
  const botonVerComentarios = tarjeta.querySelector(".boton-ver-comentarios");
  const listaComentarios = tarjeta.querySelector(".lista-comentarios");

  botonVerComentarios.addEventListener("click", async () => {
    const yaVisible = !bloqueComentarios.classList.contains("oculto");
    if (yaVisible) {
      bloqueComentarios.classList.add("oculto");
      return;
    }
    bloqueComentarios.classList.remove("oculto");
    await cargarComentarios(publicacion._id, listaComentarios, contexto);
  });

  // --- Formulario para comentar ---
  const formComentario = tarjeta.querySelector(".form-comentario");
  formComentario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const textarea = formComentario.querySelector("textarea");
    const contenido = textarea.value.trim();
    if (!contenido) return;

    try {
      await llamarApi(`/api/publicaciones/${publicacion._id}/comentarios`, {
        method: "POST",
        body: JSON.stringify({ contenido }),
      });
      textarea.value = "";
      await cargarComentarios(publicacion._id, listaComentarios, contexto);
      const contador = tarjeta.querySelector(".contador-comentarios");
      contador.textContent = Number(contador.textContent) + 1;
    } catch (error) {
      alert(error.message);
    }
  });

  return nodo;
}

async function cargarComentarios(idPublicacion, contenedor, contexto) {
  contenedor.innerHTML = `<p>Cargando comentarios...</p>`;
  try {
    const comentarios = await llamarApi(`/api/publicaciones/${idPublicacion}/comentarios`);
    contenedor.innerHTML = "";

    if (comentarios.length === 0) {
      contenedor.innerHTML = `<p>Sé el primero en comentar con empatía.</p>`;
      return;
    }

    comentarios.forEach((comentario) => {
      const div = document.createElement("div");
      div.className = "comentario" + (comentario.esPrioritario ? " comentario--prioritario" : "");
      div.innerHTML = `
        <div class="cabecera-comentario">
          <span class="autor-comentario">${escaparHtml(comentario.nombreMostrado)} ${comentario.esPrioritario ? "🩺" : ""}</span>
          <span class="fecha-comentario">${formatearFecha(comentario.fecha)}</span>
        </div>
        <div class="contenido-comentario">${escaparHtml(comentario.contenido)}</div>
      `;

      // Solo se puede eliminar comentarios cuando la publicación es propia
      if (contexto === "mias") {
        const botonEliminar = document.createElement("button");
        botonEliminar.className = "boton-texto boton-pequeno";
        botonEliminar.textContent = "Eliminar comentario";
        botonEliminar.addEventListener("click", async () => {
          try {
            await llamarApi(`/api/comentarios/${comentario._id}`, { method: "DELETE" });
            await cargarComentarios(idPublicacion, contenedor, contexto);
            const tarjeta = contenedor.closest(".tarjeta-publicacion");
            const contador = tarjeta.querySelector(".contador-comentarios");
            contador.textContent = Math.max(0, Number(contador.textContent) - 1);
          } catch (error) {
            alert(error.message);
          }
        });
        div.appendChild(botonEliminar);
      }

      contenedor.appendChild(div);
    });
  } catch (error) {
    contenedor.innerHTML = `<p>${escaparHtml(error.message)}</p>`;
  }
}

async function reaccionar(idPublicacion, tipo, contexto) {
  try {
    await llamarApi(`/api/publicaciones/${idPublicacion}/reacciones`, {
      method: "POST",
      body: JSON.stringify({ tipo }),
    });
    cargarPublicaciones(contexto);
  } catch (error) {
    alert(error.message);
  }
}

async function eliminarPublicacion(idPublicacion) {
  if (!confirm("¿Seguro que quieres eliminar esta publicación? Esta acción no se puede deshacer.")) return;
  try {
    await llamarApi(`/api/publicaciones/${idPublicacion}`, { method: "DELETE" });
    cargarPublicaciones("mias");
  } catch (error) {
    alert(error.message);
  }
}
