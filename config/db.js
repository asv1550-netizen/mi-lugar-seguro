const mongoose = require("mongoose");

const MONGO_URL =
  process.env.MONGO_URL || "mongodb://127.0.0.1:27017/mi_lugar_seguro";

async function conectarBaseDeDatos() {
  try {
    await mongoose.connect(MONGO_URL);
    console.log("✅ Conectado a MongoDB:", MONGO_URL);
  } catch (error) {
    console.error("❌ Error al conectar con MongoDB:", error.message);
    console.log("⏳ Reintentando en 5 segundos...");
    setTimeout(conectarBaseDeDatos, 5000);
  }
}

module.exports = conectarBaseDeDatos;
