const Usuario = require("../models/Usuario");

// Genera un alias público del estilo "Anónimo-4821" y verifica que no
// esté siendo usado ya por otro usuario anónimo.
async function generarAliasAnonimo() {
  let alias;
  let existe = true;
  let intentos = 0;

  while (existe && intentos < 15) {
    const numero = Math.floor(1000 + Math.random() * 9000);
    alias = `Anónimo-${numero}`;
    existe = await Usuario.exists({ aliasAnonimo: alias });
    intentos++;
  }

  return alias;
}

module.exports = generarAliasAnonimo;
