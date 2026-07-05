const mongoose = require("mongoose");

const usuarioSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  rol: {
    type: String,
    enum: ["anonimo", "psicologo", "moderador"],
    required: true,
  },
  // Solo se usa cuando el rol es "anonimo": es el nombre público que
  // ven los demás usuarios (nunca se muestra el correo real).
  aliasAnonimo: {
    type: String,
  },
  // Solo se usa cuando el rol es "psicologo" (y opcionalmente "moderador"):
  // nombre público real que se muestra en sus publicaciones y comentarios.
  nombreUsuario: {
    type: String,
  },
  estado: {
    type: String,
    enum: ["activo", "sancionado", "eliminado"],
    default: "activo",
  },
  sancion: {
    motivo: { type: String, default: "" },
    fecha: { type: Date, default: null },
  },
  fechaRegistro: {
    type: Date,
    default: Date.now,
  },
});

// Nombre que se muestra públicamente según el rol del usuario
usuarioSchema.methods.obtenerNombrePublico = function () {
  if (this.rol === "psicologo" || this.rol === "moderador") {
    return this.nombreUsuario || "Sin nombre";
  }
  return this.aliasAnonimo || "Anónimo";
};

// Nunca exponer el hash de la contraseña al convertir a JSON
usuarioSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    return ret;
  },
});

module.exports = mongoose.model("Usuario", usuarioSchema);
