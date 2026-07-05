const jwt = require("jsonwebtoken");
const Usuario = require("../models/Usuario");

const JWT_SECRET = process.env.JWT_SECRET || "cambia_esta_clave_por_una_muy_segura";

// Verifica el token enviado en el encabezado "Authorization: Bearer <token>"
// y adjunta el usuario autenticado (ya cargado desde la base de datos) en req.usuario
async function verificarToken(req, res, next) {
  try {
    const encabezado = req.headers.authorization || "";
    const partes = encabezado.split(" ");

    if (partes.length !== 2 || partes[0] !== "Bearer") {
      return res.status(401).json({ mensaje: "No autenticado: falta el token" });
    }

    const token = partes[1];
    const payload = jwt.verify(token, JWT_SECRET);

    const usuario = await Usuario.findById(payload.id);
    if (!usuario || usuario.estado === "eliminado") {
      return res.status(401).json({ mensaje: "La sesión ya no es válida" });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    return res.status(401).json({ mensaje: "Token inválido o expirado" });
  }
}

module.exports = { verificarToken, JWT_SECRET };
