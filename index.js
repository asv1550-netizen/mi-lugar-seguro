require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");

const conectarBaseDeDatos = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const publicacionRoutes = require("./routes/publicacionRoutes");
const comentarioRoutes = require("./routes/comentarioRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// =====================
// Middleware
// =====================
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// =====================
// Conexión a MongoDB
// =====================
conectarBaseDeDatos();

// =====================
// Rutas de la API
// =====================
app.use("/api/auth", authRoutes);
app.use("/api/publicaciones", publicacionRoutes);
app.use("/api/comentarios", comentarioRoutes);
app.use("/api/admin", adminRoutes);

// =====================
// Páginas de la interfaz
// =====================
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/muro", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "muro.html"));
});

app.get("/panel-moderador", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "panel-moderador.html"));
});

// =====================
// Arrancar servidor (escuchar en todas las interfaces, clave para Apache/proxy)
// =====================
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🌱 Mi Lugar Seguro corriendo en el puerto ${PORT}`);
});
