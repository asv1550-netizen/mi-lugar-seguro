// =========================================================
// Utilidades comunes: sesión (localStorage) y llamadas a la API
// =========================================================

const Sesion = {
  guardar(token, usuario) {
    localStorage.setItem("mls_token", token);
    localStorage.setItem("mls_usuario", JSON.stringify(usuario));
  },
  obtenerToken() {
    return localStorage.getItem("mls_token");
  },
  obtenerUsuario() {
    const datos = localStorage.getItem("mls_usuario");
    return datos ? JSON.parse(datos) : null;
  },
  cerrar() {
    localStorage.removeItem("mls_token");
    localStorage.removeItem("mls_usuario");
    window.location.href = "/";
  },
  // Redirige a la página de acceso si no hay sesión, o si el rol
  // no corresponde a la página actual.
  exigirRol(rolesPermitidos) {
    const token = this.obtenerToken();
    const usuario = this.obtenerUsuario();
    if (!token || !usuario || !rolesPermitidos.includes(usuario.rol)) {
      window.location.href = "/";
      return null;
    }
    return usuario;
  },
};

async function llamarApi(ruta, opciones = {}) {
  const token = Sesion.obtenerToken();
  const encabezados = { "Content-Type": "application/json" };
  if (token) encabezados.Authorization = `Bearer ${token}`;

  const respuesta = await fetch(ruta, {
    ...opciones,
    headers: { ...encabezados, ...(opciones.headers || {}) },
  });

  const datos = await respuesta.json().catch(() => ({}));

  if (respuesta.status === 401) {
    Sesion.cerrar();
    throw new Error(datos.mensaje || "Sesión expirada");
  }

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Ocurrió un error inesperado");
  }

  return datos;
}

function formatearFecha(fechaIso) {
  const fecha = new Date(fechaIso);
  return fecha.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

const ETIQUETAS_REACCION = {
  apoyo: "🤍 Apoyo",
  fuerza: "💪 Fuerza",
  abrazo: "🫂 Abrazo",
  comprendo: "🤝 Te comprendo",
};

const ETIQUETAS_ROL = {
  anonimo: "Usuario anónimo",
  psicologo: "Psicólogo/a",
  moderador: "Moderador/a",
};
