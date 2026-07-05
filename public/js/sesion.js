// =========================================================
// Lógica de la pantalla de acceso (login / registro)
// =========================================================

// Si ya hay sesión activa, redirigir directo a su panel
(function redirigirSiYaHaySesion() {
  const usuario = Sesion.obtenerUsuario();
  const token = Sesion.obtenerToken();
  if (token && usuario) {
    window.location.href = usuario.rol === "moderador" ? "/panel-moderador" : "/muro";
  }
})();

// --- Cambiar entre pestañas de Iniciar sesión / Registro ---
const botonesPestana = document.querySelectorAll("[data-pestana]");
const formLogin = document.getElementById("form-login");
const formRegistro = document.getElementById("form-registro");

botonesPestana.forEach((boton) => {
  boton.addEventListener("click", () => {
    botonesPestana.forEach((b) => b.classList.remove("activa"));
    boton.classList.add("activa");
    const esLogin = boton.dataset.pestana === "login";
    formLogin.classList.toggle("oculto", !esLogin);
    formRegistro.classList.toggle("oculto", esLogin);
  });
});

// --- Mostrar/ocultar el campo "nombre público" según el rol elegido ---
const camposRol = document.querySelectorAll('input[name="rol"]');
const campoNombreUsuario = document.getElementById("campo-nombre-usuario");
const inputNombreUsuario = document.getElementById("registro-nombre");

function actualizarCampoNombre() {
  const rolElegido = document.querySelector('input[name="rol"]:checked').value;
  const requiereNombre = rolElegido === "psicologo" || rolElegido === "moderador";
  campoNombreUsuario.classList.toggle("oculto", !requiereNombre);
  inputNombreUsuario.required = requiereNombre;
}
camposRol.forEach((input) => input.addEventListener("change", actualizarCampoNombre));
actualizarCampoNombre();

// --- Envío del formulario de inicio de sesión ---
formLogin.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const mensaje = document.getElementById("login-mensaje");
  mensaje.innerHTML = "";

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  try {
    const datos = await llamarApi("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    Sesion.guardar(datos.token, datos.usuario);
    window.location.href = datos.usuario.rol === "moderador" ? "/panel-moderador" : "/muro";
  } catch (error) {
    mensaje.innerHTML = `<div class="mensaje-alerta mensaje-alerta--error">${escaparHtml(error.message)}</div>`;
  }
});

// --- Envío del formulario de registro ---
formRegistro.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const mensaje = document.getElementById("registro-mensaje");
  mensaje.innerHTML = "";

  const rol = document.querySelector('input[name="rol"]:checked').value;
  const email = document.getElementById("registro-email").value.trim();
  const password = document.getElementById("registro-password").value;
  const password2 = document.getElementById("registro-password2").value;
  const nombreUsuario = inputNombreUsuario.value.trim();

  if (password !== password2) {
    mensaje.innerHTML = `<div class="mensaje-alerta mensaje-alerta--error">Las contraseñas no coinciden</div>`;
    return;
  }

  try {
    const datos = await llamarApi("/api/auth/registro", {
      method: "POST",
      body: JSON.stringify({ email, password, rol, nombreUsuario }),
    });
    Sesion.guardar(datos.token, datos.usuario);
    window.location.href = datos.usuario.rol === "moderador" ? "/panel-moderador" : "/muro";
  } catch (error) {
    mensaje.innerHTML = `<div class="mensaje-alerta mensaje-alerta--error">${escaparHtml(error.message)}</div>`;
  }
});
