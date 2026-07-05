const express = require("express");

const Comentario = require("../models/Comentario");
const Publicacion = require("../models/Publicacion");
const { verificarToken } = require("../middleware/auth");

const router = express.Router();

router.use(verificarToken);

// =====================
// Eliminar un comentario
//
// Regla del negocio: un usuario (anónimo o psicólogo) solo puede eliminar
// comentarios que estén dentro de SUS PROPIAS publicaciones, sin importar
// quién haya escrito el comentario. Un moderador puede eliminar cualquier
// comentario de cualquier publicación.
// =====================
router.delete("/:id", async (req, res) => {
  try {
    const comentario = await Comentario.findById(req.params.id);
    if (!comentario) {
      return res.status(404).json({ mensaje: "El comentario ya no existe" });
    }

    const publicacion = await Publicacion.findById(comentario.publicacion);
    const esDuenoDeLaPublicacion =
      publicacion && String(publicacion.autor) === String(req.usuario._id);
    const esModerador = req.usuario.rol === "moderador";

    if (!esDuenoDeLaPublicacion && !esModerador) {
      return res.status(403).json({
        mensaje: "Solo puedes eliminar comentarios de tus propias publicaciones",
      });
    }

    await comentario.deleteOne();
    res.json({ mensaje: "Comentario eliminado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al eliminar el comentario" });
  }
});

module.exports = router;
