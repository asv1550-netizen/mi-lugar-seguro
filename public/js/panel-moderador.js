// =========================================================
// Lógica del panel de moderación (solo rol "moderador")
// =========================================================

const moderadorActual = Sesion.exigirRol(["moderador"]);
if (moderadorActual) iniciarPanel(moderadorActual);

function iniciarPanel(usuario) {
  document.getElementById("nombre-publico").textContent = usuario.nombrePublico;
  document.getElementById("boton-salir").addEventListener("click", () => Sesion.cerrar());

  const botonesVista = document.querySelectorAll("[data-vista]");
  const vistas = {
    usuarios: document.getElementById("vista-usuarios"),
    publicaciones: document.getElementById("vista-publicaciones"),
    comentarios: document.getElementById("vista-comentarios"),
  };

  botonesVista.forEach((boton) => {
    boton.addEventListener("click", () => {
      botonesVista.forEach((b) => b.classList.remove("activa"));
      boton.classList.add("activa");
      Object.entries(vistas).forEach(([clave, seccion]) => {
        seccion.classList.toggle("oculto", clave !== boton.dataset.vista);
      });
    });
  });

  cargarUsuarios();
  cargarPublicaciones();
  cargarComentarios();
}

// =====================
// Usuarios
// =====================
async function cargarUsuarios() {
  const cuerpo = document.getElementById("cuerpo-tabla-usuarios");
  try {
    const usuarios = await llamarApi("/api/admin/usuarios");

    document.getElementById("numero-usuarios").textContent = usuarios.length;
    document.getElementById("numero-sancionados").textContent = usuarios.filter(
      (u) => u.estado === "sancionado"
    ).length;

    cuerpo.innerHTML = "";
    usuarios.forEach((u) => cuerpo.appendChild(crearFilaUsuario(u)));
  } catch (error) {
    cuerpo.innerHTML = `<tr><td colspan="6">${escaparHtml(error.message)}</td></tr>`;
  }
}

function crearFilaUsuario(u) {
  const fila = document.createElement("tr");
  const nombre = u.rol === "anonimo" ? u.aliasAnonimo : u.nombreUsuario;

  const claseEstado =
    u.estado === "sancionado" ? "estado-sancionado" : u.estado === "eliminado" ? "estado-eliminado" : "";
  const textoEstado = u.estado === "activo" ? "Activo" : u.estado === "sancionado" ? "Sancionado" : "Eliminado";

  fila.innerHTML = `
    <td><strong>${escaparHtml(nombre || "—")}</strong></td>
    <td>${escaparHtml(u.email)}</td>
    <td><span class="chip-rol chip-rol--${u.rol}">${ETIQUETAS_ROL[u.rol]}</span></td>
    <td><span class="estado-punto ${claseEstado}">${textoEstado}</span>${u.sancion?.motivo ? `<br><small>${escaparHtml(u.sancion.motivo)}</small>` : ""}</td>
    <td>${formatearFecha(u.fechaRegistro)}</td>
    <td class="celda-acciones"></td>
  `;

  const celdaAcciones = fila.querySelector(".celda-acciones");

  if (u.rol !== "moderador" && u.estado !== "eliminado") {
    const botonSancion = document.createElement("button");
    botonSancion.className = "boton boton-secundario boton-pequeno";
    botonSancion.textContent = u.estado === "sancionado" ? "Levantar sanción" : "Sancionar";
    botonSancion.addEventListener("click", () => alternarSancion(u));
    celdaAcciones.appendChild(botonSancion);

    const botonEliminar = document.createElement("button");
    botonEliminar.className = "boton boton-peligro boton-pequeno";
    botonEliminar.textContent = "Eliminar";
    botonEliminar.addEventListener("click", () => eliminarUsuario(u));
    celdaAcciones.appendChild(botonEliminar);
  } else {
    celdaAcciones.innerHTML = "<span>—</span>";
  }

  return fila;
}

async function alternarSancion(u) {
  let motivo = "";
  if (u.estado !== "sancionado") {
    motivo = prompt("¿Cuál es el motivo de la sanción?");
    if (motivo === null) return;
    if (!motivo.trim()) {
      alert("Debes indicar un motivo");
      return;
    }
  }
  try {
    await llamarApi(`/api/admin/usuarios/${u._id}/sancionar`, {
      method: "POST",
      body: JSON.stringify({ motivo }),
    });
    cargarUsuarios();
  } catch (error) {
    alert(error.message);
  }
}

async function eliminarUsuario(u) {
  if (!confirm(`¿Eliminar la cuenta de ${u.email}? Esta acción no se puede deshacer.`)) return;
  try {
    await llamarApi(`/api/admin/usuarios/${u._id}`, { method: "DELETE" });
    cargarUsuarios();
  } catch (error) {
    alert(error.message);
  }
}

// =====================
// Publicaciones
// =====================
async function cargarPublicaciones() {
  const cuerpo = document.getElementById("cuerpo-tabla-publicaciones");
  try {
    const publicaciones = await llamarApi("/api/admin/publicaciones");
    document.getElementById("numero-publicaciones").textContent = publicaciones.length;

    cuerpo.innerHTML = "";
    publicaciones.forEach((p) => {
      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td><span class="chip-rol chip-rol--${p.rolAutor}">${escaparHtml(p.nombreMostrado)}</span></td>
        <td><span class="chip-tema">${escaparHtml(p.tema)}</span></td>
        <td>${escaparHtml(p.contenido)}</td>
        <td>${formatearFecha(p.fecha)}</td>
        <td class="celda-acciones"></td>
      `;
      const boton = document.createElement("button");
      boton.className = "boton boton-peligro boton-pequeno";
      boton.textContent = "Eliminar";
      boton.addEventListener("click", async () => {
        if (!confirm("¿Eliminar esta publicación y todos sus comentarios?")) return;
        try {
          await llamarApi(`/api/publicaciones/${p._id}`, { method: "DELETE" });
          cargarPublicaciones();
          cargarComentarios();
        } catch (error) {
          alert(error.message);
        }
      });
      fila.querySelector(".celda-acciones").appendChild(boton);
      cuerpo.appendChild(fila);
    });
  } catch (error) {
    cuerpo.innerHTML = `<tr><td colspan="5">${escaparHtml(error.message)}</td></tr>`;
  }
}

// =====================
// Comentarios
// =====================
async function cargarComentarios() {
  const cuerpo = document.getElementById("cuerpo-tabla-comentarios");
  try {
    const comentarios = await llamarApi("/api/admin/comentarios");

    cuerpo.innerHTML = "";
    comentarios.forEach((c) => {
      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td><span class="chip-rol chip-rol--${c.rolAutor}">${escaparHtml(c.nombreMostrado)}</span></td>
        <td>${escaparHtml(c.contenido)}</td>
        <td>${formatearFecha(c.fecha)}</td>
        <td class="celda-acciones"></td>
      `;
      const boton = document.createElement("button");
      boton.className = "boton boton-peligro boton-pequeno";
      boton.textContent = "Eliminar";
      boton.addEventListener("click", async () => {
        if (!confirm("¿Eliminar este comentario?")) return;
        try {
          await llamarApi(`/api/comentarios/${c._id}`, { method: "DELETE" });
          cargarComentarios();
        } catch (error) {
          alert(error.message);
        }
      });
      fila.querySelector(".celda-acciones").appendChild(boton);
      cuerpo.appendChild(fila);
    });
  } catch (error) {
    cuerpo.innerHTML = `<tr><td colspan="4">${escaparHtml(error.message)}</td></tr>`;
  }
}
