'use strict';
// Logica del juego: tablero 4x4x4. Casilla i = z*16 + y*4 + x
// Jugador 0 = X, jugador 1 = O, casilla vacia = null

// Genera las 76 lineas ganadoras: 13 direcciones x puntos de inicio validos
function generarLineas() {
  const dirs = [];
  for (let dz = -1; dz <= 1; dz++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (dz === 0 && dy === 0 && dx === 0) continue;
        // solo una direccion de cada par opuesto
        if (dz > 0 || (dz === 0 && dy > 0) || (dz === 0 && dy === 0 && dx > 0)) dirs.push([dz, dy, dx]);
      }
  const lineas = [];
  for (const [dz, dy, dx] of dirs)
    for (let z = 0; z < 4; z++)
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const ez = z + 3 * dz, ey = y + 3 * dy, ex = x + 3 * dx;
          if (ez < 0 || ez > 3 || ey < 0 || ey > 3 || ex < 0 || ex > 3) continue;
          const celdas = [];
          for (let k = 0; k < 4; k++) celdas.push((z + k * dz) * 16 + (y + k * dy) * 4 + (x + k * dx));
          lineas.push({ celdas, tipo: [dz, dy, dx].filter((v) => v !== 0).length });
        }
  return lineas;
}

// tipo 1 = eje (48), tipo 2 = diagonal de plano (24), tipo 3 = diagonal espacial (4)
const LINEAS = generarLineas();

function nuevaPartida() {
  return { tablero: new Array(64).fill(null), turno: 0, estado: 'jugando', ganador: null, linea: null };
}

function buscarLinea(tablero, i, jugador) {
  for (const l of LINEAS) {
    if (!l.celdas.includes(i)) continue;
    if (l.celdas.every((c) => tablero[c] === jugador)) return l.celdas;
  }
  return null;
}

// Intenta una jugada. Devuelve { ok: true } o { ok: false, error }
function jugar(partida, jugador, i) {
  if (partida.estado !== 'jugando') return { ok: false, error: 'La partida ya terminó. Reinicia para jugar de nuevo.' };
  if (partida.turno !== jugador) return { ok: false, error: 'No es tu turno.' };
  if (!Number.isInteger(i) || i < 0 || i > 63) return { ok: false, error: 'Casilla inválida.' };
  if (partida.tablero[i] !== null) return { ok: false, error: 'Jugada inválida: la casilla está ocupada.' };

  partida.tablero[i] = jugador;
  const linea = buscarLinea(partida.tablero, i, jugador);
  if (linea) {
    partida.estado = 'ganada';
    partida.ganador = jugador;
    partida.linea = linea;
  } else if (partida.tablero.every((c) => c !== null)) {
    partida.estado = 'empate';
  } else {
    partida.turno = jugador === 0 ? 1 : 0;
  }
  return { ok: true };
}

module.exports = { LINEAS, nuevaPartida, jugar, buscarLinea };
