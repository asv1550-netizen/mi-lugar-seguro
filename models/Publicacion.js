const mongoose = require("mongoose");

const TEMAS_VALIDOS = [
  "Ansiedad",
  "Depresión",
  "Duelo",
  "Relaciones",
  "Autoestima",
  "Familia",
  "Estrés académico o laboral",
  "Otro",
];

const reaccionSchema = new mongoose.Schema(
  {
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
    tipo: {
      type: String,
      enum: ["apoyo", "fuerza", "abrazo", "comprendo"],
      required: true,
    },
  },
  { _id: false }
);

const publicacionSchema = new mongoose.Schema({
  autor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Usuario",
    required: true,
  },
  // Se guarda una "foto" del rol y del nombre a mostrar en el momento de
  // crear la publicación, para que la presentación no cambie con el tiempo.
  rolAutor: {
    type: String,
    enum: ["anonimo", "psicologo", "moderador"],
    required: true,
  },
  nombreMostrado: {
    type: String,
    required: true,
  },
  tema: {
    type: String,
    enum: TEMAS_VALIDOS,
    default: "Otro",
  },
  contenido: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000,
  },
  reacciones: {
    type: [reaccionSchema],
    default: [],
  },
  fecha: {
    type: Date,
    default: Date.now,
  },
});

publicacionSchema.set("toJSON", {
  virtuals: true,
});

publicacionSchema.virtual("conteoReacciones").get(function () {
  const conteo = { apoyo: 0, fuerza: 0, abrazo: 0, comprendo: 0 };
  for (const r of this.reacciones) {
    if (conteo[r.tipo] !== undefined) conteo[r.tipo]++;
  }
  return conteo;
});

module.exports = mongoose.model("Publicacion", publicacionSchema);
module.exports.TEMAS_VALIDOS = TEMAS_VALIDOS;
