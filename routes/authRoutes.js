const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Usuario = require("../models/Usuario");
const generarAliasAnonimo = require("../utils/generarAlias");
const { verificarToken, JWT_SECRET } = require("../middleware/auth");

const router = express.Router();
const JWT_EXPIRA_EN = process.env.JWT_EXPIRA_EN || "7d";

function firmarToken(usuario) {
  return jwt.sign({ id: usuario._id, rol: usuario.rol }, JWT_SECRET, {
    expiresIn: JWT_EXPIRA_EN,
  });
}

function perfilPublico(usuario) {
  return {
    id: usuario._id,
    email: usuario.email,
    rol: usuario.rol,
    nombrePublico: usuario.obtenerNombrePublico(),
    estado: usuario.estado,
    sancion: usuario.sancion,
  };
}

// =====================
// Registro
// =====================
router.post("/registro", async (req, res) => {
  try {
    const { email, password, rol, nombreUsuario } = req.body;

    if (!email || !password || !rol) {
      return res.status(400).json({ mensaje: "Correo, contraseña y rol son obligatorios" });
    }

    if (!["anonimo", "psicologo", "moderador"].includes(rol)) {
      return res.status(400).json({ mensaje: "Rol no válido" });
    }

    if (password.length < 6) {
      return res.status(400).json({ mensaje: "La contraseña debe tener al menos 6 caracteres" });
    }

    if ((rol === "psicologo" || rol === "moderador") && !nombreUsuario) {
      return res
        .status(400)
        .json({ mensaje: "Debes indicar un nombre de usuario para este rol" });
    }

    const yaExiste = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (yaExiste) {
      return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const datosUsuario = {
      email: email.toLowerCase().trim(),
      passwordHash,
      rol,
    };

    if (rol === "anonimo") {
      datosUsuario.aliasAnonimo = await generarAliasAnonimo();
    } else {
      datosUsuario.nombreUsuario = nombreUsuario.trim();
    }

    const usuario = await Usuario.create(datosUsuario);
    const token = firmarToken(usuario);

    res.status(201).json({ token, usuario: perfilPublico(usuario) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al registrar el usuario" });
  }
});

// =====================
// Inicio de sesión
// =====================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ mensaje: "Correo y contraseña son obligatorios" });
    }

    const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
    if (!usuario || usuario.estado === "eliminado") {
      return res.status(401).json({ mensaje: "Correo o contraseña incorrectos" });
    }

    const coincide = await bcrypt.compare(password, usuario.passwordHash);
    if (!coincide) {
      return res.status(401).json({ mensaje: "Correo o contraseña incorrectos" });
    }

    const token = firmarToken(usuario);
    res.json({ token, usuario: perfilPublico(usuario) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al iniciar sesión" });
  }
});

// =====================
// Perfil del usuario autenticado
// =====================
router.get("/perfil", verificarToken, (req, res) => {
  res.json({ usuario: perfilPublico(req.usuario) });
});

module.exports = router;
