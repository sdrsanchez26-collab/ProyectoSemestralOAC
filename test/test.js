'use strict';
// Pruebas reproducibles: npm test
const assert = require('assert');
const WebSocket = require('ws');
const { LINEAS } = require('../game');
const { crearServidor } = require('../server');

// 1) Las 76 lineas: 48 ejes, 24 diagonales de plano, 4 diagonales espaciales
assert.strictEqual(LINEAS.length, 76);
assert.strictEqual(LINEAS.filter((l) => l.tipo === 1).length, 48);
assert.strictEqual(LINEAS.filter((l) => l.tipo === 2).length, 24);
assert.strictEqual(LINEAS.filter((l) => l.tipo === 3).length, 4);
console.log('OK  76 líneas (48 ejes + 24 diagonales de plano + 4 espaciales)');

function cliente(port) {
  return new Promise((resolve) => {
    const ws = new WebSocket('ws://localhost:' + port);
    ws.cola = [];
    ws.esperando = null;
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (ws.esperando) { const f = ws.esperando; ws.esperando = null; f(m); } else ws.cola.push(m);
    });
    ws.siguiente = () => new Promise((r) => { if (ws.cola.length) r(ws.cola.shift()); else ws.esperando = r; });
    ws.on('open', () => resolve(ws));
  });
}
const enviar = (ws, o) => ws.send(JSON.stringify(o));
const vaciar = (ws) => new Promise((r) => setTimeout(() => { ws.cola.length = 0; r(); }, 100));

(async () => {
  const server = crearServidor();
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;

  const a = await cliente(port);
  let m = await a.siguiente();
  assert.strictEqual(m.you, 0); assert.strictEqual(m.conectados, 1);
  const b = await cliente(port);
  m = await b.siguiente();
  assert.strictEqual(m.you, 1); assert.strictEqual(m.conectados, 2);
  await vaciar(a); await vaciar(b);
  console.log('OK  dos jugadores asignados (X y O)');

  // tercer cliente rechazado
  const c = await cliente(port);
  m = await c.siguiente();
  assert.strictEqual(m.type, 'full');
  console.log('OK  tercer cliente rechazado');

  // turno incorrecto
  enviar(b, { type: 'move', i: 5 });
  m = await b.siguiente();
  assert.strictEqual(m.type, 'error');
  console.log('OK  turno incorrecto rechazado');

  // jugada valida, luego casilla ocupada
  enviar(a, { type: 'move', i: 0 });
  m = await a.siguiente(); assert.strictEqual(m.tablero[0], 0); assert.strictEqual(m.turno, 1);
  m = await b.siguiente(); assert.strictEqual(m.tablero[0], 0); // mismo estado en ambos
  enviar(b, { type: 'move', i: 0 });
  m = await b.siguiente(); assert.strictEqual(m.type, 'error');
  console.log('OK  sincronización y casilla ocupada rechazada');

  // victoria por diagonal espacial: 0, 21, 42, 63
  const jugadas = [[b, 1], [a, 21], [b, 2], [a, 42], [b, 3], [a, 63]];
  for (const [ws, i] of jugadas) { enviar(ws, { type: 'move', i }); do { m = await ws.siguiente(); } while (m.type !== 'state' || m.tablero[i] === null); }
  assert.strictEqual(m.estado, 'ganada');
  assert.strictEqual(m.ganador, 0);
  assert.deepStrictEqual(m.linea, [0, 21, 42, 63]);
  await vaciar(a);
  enviar(a, { type: 'restart' }); // reinicia tras victoria
  m = await a.siguiente();
  assert.strictEqual(m.estado, 'jugando');
  assert.ok(m.tablero.every((v) => v === null));
  console.log('OK  victoria espacial detectada y reinicio sin reiniciar el servidor');

  // desconexion
  await vaciar(b);
  a.close();
  m = await b.siguiente();
  assert.strictEqual(m.conectados, 1);
  console.log('OK  desconexión notificada al otro jugador');

  b.close(); c.close(); server.close();
  console.log('\nTodas las pruebas pasaron.');
  process.exit(0);
})().catch((e) => { console.error('FALLÓ:', e); process.exit(1); });
