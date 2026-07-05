const express = require("express");

const Usuario = require("../models/Usuario");
const Publicacion = require("../models/Publicacion");
const Comentario = require("../models/Comentario");
const { verificarToken } = require("../middleware/auth");
const { permitirRoles } = require("../middleware/roles");

const router = express.Router();

// Todas las rutas de este archivo son exclusivas del moderador
router.use(verificarToken, permitirRoles("moderador"));

// =====================
// Listar todos los usuarios registrados
// =====================
router.get("/usuarios", async (req, res) => {
  try {
    const usuarios = await Usuario.find().sort({ fechaRegistro: -1 });
    res.json(usuarios);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener los usuarios" });
  }
});

// =====================
// Sancionar / levantar sanción a un usuario anónimo o psicólogo
// =====================
router.post("/usuarios/:id/sancionar", async (req, res) => {
  try {
    const { motivo } = req.body;
    const usuario = await Usuario.findById(req.params.id);

    if (!usuario) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }
    if (usuario.rol === "moderador") {
      return res.status(403).json({ mensaje: "No puedes sancionar a otro moderador" });
    }

    if (usuario.estado === "sancionado") {
      usuario.estado = "activo";
      usuario.sancion = { motivo: "", fecha: null };
    } else {
      if (!motivo || !motivo.trim()) {
        return res.status(400).json({ mensaje: "Debes indicar el motivo de la sanción" });
      }
      usuario.estado = "sancionado";
      usuario.sancion = { motivo: motivo.trim(), fecha: new Date() };
    }

    await usuario.save();
    res.json({ mensaje: "Estado del usuario actualizado", usuario });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al sancionar al usuario" });
  }
});

// =====================
// Eliminar (desactivar) un usuario anónimo o psicólogo
// =====================
router.delete("/usuarios/:id", async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }
    if (usuario.rol === "moderador") {
      return res.status(403).json({ mensaje: "No puedes eliminar a otro moderador" });
    }

    usuario.estado = "eliminado";
    await usuario.save();

    res.json({ mensaje: "Usuario eliminado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al eliminar el usuario" });
  }
});

// =====================
// Ver todas las publicaciones de la plataforma
// =====================
router.get("/publicaciones", async (req, res) => {
  try {
    const publicaciones = await Publicacion.find().sort({ fecha: -1 });
    res.json(publicaciones);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener las publicaciones" });
  }
});

// =====================
// Ver todos los comentarios de la plataforma
// =====================
router.get("/comentarios", async (req, res) => {
  try {
    const comentarios = await Comentario.find().sort({ fecha: -1 });
    res.json(comentarios);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener los comentarios" });
  }
});

module.exports = router;
