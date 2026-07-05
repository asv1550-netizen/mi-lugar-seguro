const mongoose = require("mongoose");

const comentarioSchema = new mongoose.Schema({
  publicacion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Publicacion",
    required: true,
  },
  autor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Usuario",
    required: true,
  },
  rolAutor: {
    type: String,
    enum: ["anonimo", "psicologo", "moderador"],
    required: true,
  },
  nombreMostrado: {
    type: String,
    required: true,
  },
  contenido: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000,
  },
  // Los comentarios de un psicólogo se destacan visualmente como
  // de mayor relevancia frente a los de un usuario anónimo.
  esPrioritario: {
    type: Boolean,
    default: false,
  },
  fecha: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Comentario", comentarioSchema);
