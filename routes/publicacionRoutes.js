const express = require("express");

const Publicacion = require("../models/Publicacion");
const Comentario = require("../models/Comentario");
const { verificarToken } = require("../middleware/auth");
const { bloquearSancionados } = require("../middleware/roles");

const router = express.Router();

// Todas las rutas de este archivo requieren sesión iniciada
router.use(verificarToken);

// =====================
// Crear publicación
// =====================
router.post("/", bloquearSancionados, async (req, res) => {
  try {
    const { contenido, tema } = req.body;

    if (!contenido || !contenido.trim()) {
      return res.status(400).json({ mensaje: "La publicación no puede estar vacía" });
    }

    const publicacion = await Publicacion.create({
      autor: req.usuario._id,
      rolAutor: req.usuario.rol,
      nombreMostrado: req.usuario.obtenerNombrePublico(),
      contenido: contenido.trim(),
      tema: tema || "Otro",
    });

    res.status(201).json(publicacion);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al crear la publicación" });
  }
});

// =====================
// Publicaciones de otros usuarios (el muro principal)
// =====================
router.get("/otras", async (req, res) => {
  try {
    const publicaciones = await Publicacion.find({ autor: { $ne: req.usuario._id } }).sort({
      fecha: -1,
    });

    const conConteoComentarios = await agregarConteoComentarios(publicaciones);
    res.json(conConteoComentarios);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener las publicaciones" });
  }
});

// =====================
// Mis propias publicaciones
// =====================
router.get("/mias", async (req, res) => {
  try {
    const publicaciones = await Publicacion.find({ autor: req.usuario._id }).sort({ fecha: -1 });

    const conConteoComentarios = await agregarConteoComentarios(publicaciones);
    res.json(conConteoComentarios);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener tus publicaciones" });
  }
});

async function agregarConteoComentarios(publicaciones) {
  const ids = publicaciones.map((p) => p._id);
  const conteos = await Comentario.aggregate([
    { $match: { publicacion: { $in: ids } } },
    { $group: { _id: "$publicacion", total: { $sum: 1 } } },
  ]);
  const mapaConteos = new Map(conteos.map((c) => [String(c._id), c.total]));
  return publicaciones.map((p) => {
    const objeto = p.toJSON();
    objeto.totalComentarios = mapaConteos.get(String(p._id)) || 0;
    return objeto;
  });
}

// =====================
// Ver comentarios de una publicación
// =====================
router.get("/:id/comentarios", async (req, res) => {
  try {
    const comentarios = await Comentario.find({ publicacion: req.params.id }).sort({
      esPrioritario: -1,
      fecha: 1,
    });
    res.json(comentarios);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener los comentarios" });
  }
});

// =====================
// Comentar una publicación
// =====================
router.post("/:id/comentarios", bloquearSancionados, async (req, res) => {
  try {
    const { contenido } = req.body;
    if (!contenido || !contenido.trim()) {
      return res.status(400).json({ mensaje: "El comentario no puede estar vacío" });
    }

    const publicacion = await Publicacion.findById(req.params.id);
    if (!publicacion) {
      return res.status(404).json({ mensaje: "La publicación ya no existe" });
    }

    const comentario = await Comentario.create({
      publicacion: publicacion._id,
      autor: req.usuario._id,
      rolAutor: req.usuario.rol,
      nombreMostrado: req.usuario.obtenerNombrePublico(),
      contenido: contenido.trim(),
      esPrioritario: req.usuario.rol === "psicologo",
    });

    res.status(201).json(comentario);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al crear el comentario" });
  }
});

// =====================
// Reaccionar a una publicación (alternar reacción)
// =====================
router.post("/:id/reacciones", bloquearSancionados, async (req, res) => {
  try {
    const { tipo } = req.body;
    const tiposValidos = ["apoyo", "fuerza", "abrazo", "comprendo"];
    if (!tiposValidos.includes(tipo)) {
      return res.status(400).json({ mensaje: "Tipo de reacción no válido" });
    }

    const publicacion = await Publicacion.findById(req.params.id);
    if (!publicacion) {
      return res.status(404).json({ mensaje: "La publicación ya no existe" });
    }

    const indiceExistente = publicacion.reacciones.findIndex(
      (r) => String(r.usuario) === String(req.usuario._id)
    );

    if (indiceExistente >= 0) {
      const mismaReaccion = publicacion.reacciones[indiceExistente].tipo === tipo;
      publicacion.reacciones.splice(indiceExistente, 1);
      if (!mismaReaccion) {
        publicacion.reacciones.push({ usuario: req.usuario._id, tipo });
      }
    } else {
      publicacion.reacciones.push({ usuario: req.usuario._id, tipo });
    }

    await publicacion.save();
    res.json({ conteoReacciones: publicacion.conteoReacciones });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al registrar la reacción" });
  }
});

// =====================
// Eliminar una publicación (dueño o moderador)
// =====================
router.delete("/:id", async (req, res) => {
  try {
    const publicacion = await Publicacion.findById(req.params.id);
    if (!publicacion) {
      return res.status(404).json({ mensaje: "La publicación ya no existe" });
    }

    const esDueno = String(publicacion.autor) === String(req.usuario._id);
    const esModerador = req.usuario.rol === "moderador";

    if (!esDueno && !esModerador) {
      return res.status(403).json({ mensaje: "No puedes eliminar esta publicación" });
    }

    await Comentario.deleteMany({ publicacion: publicacion._id });
    await publicacion.deleteOne();

    res.json({ mensaje: "Publicación eliminada" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al eliminar la publicación" });
  }
});

module.exports = router;
