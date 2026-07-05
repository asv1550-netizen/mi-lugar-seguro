// Middleware "de fábrica": permitirRoles("moderador") crea un middleware
// que solo deja pasar a usuarios con ese rol.
function permitirRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({ mensaje: "No tienes permiso para esta acción" });
    }
    next();
  };
}

// Bloquea las acciones de creación (publicar, comentar, reaccionar)
// para usuarios que estén sancionados por un moderador.
function bloquearSancionados(req, res, next) {
  if (req.usuario.estado === "sancionado") {
    return res.status(403).json({
      mensaje:
        "Tu cuenta está sancionada y no puede publicar, comentar ni reaccionar por ahora.",
      motivo: req.usuario.sancion?.motivo || "",
    });
  }
  next();
}

module.exports = { permitirRoles, bloquearSancionados };
