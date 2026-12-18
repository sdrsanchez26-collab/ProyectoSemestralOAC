'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const { nuevaPartida, jugar } = require('./game');

const PORT = parseInt(process.env.PORT, 10) || 3000;

function crearServidor() {
  // Estado unico de la partida: vive en el servidor
  let partida = nuevaPartida();
  const jugadores = [null, null]; // sockets de Jugador 1 (X) y Jugador 2 (O)

  const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
  const PUBLIC = path.join(__dirname, 'public');

  // Sirve los archivos estaticos de la carpeta public/ (index.html, style.css, app.js)
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    const nombre = url === '/' ? 'index.html' : path.basename(url);
    const ext = path.extname(nombre);
    if (!TIPOS[ext]) { res.writeHead(404); res.end('No encontrado'); return; }
    fs.readFile(path.join(PUBLIC, nombre), (err, data) => {
      if (err) { res.writeHead(404); res.end('No encontrado'); return; }
      res.writeHead(200, { 'Content-Type': TIPOS[ext] });
      res.end(data);
    });
  });

  const wss = new WebSocketServer({ server, maxPayload: 1024 });

  function conectados() { return jugadores.filter(Boolean).length; }

  function enviar(ws, obj) {
    if (ws.readyState === 1) ws.send(JSON.stringify(obj));
  }

  function difundir() {
    for (let s = 0; s < 2; s++) {
      if (jugadores[s]) enviar(jugadores[s], { type: 'state', you: s, conectados: conectados(), ...partida });
    }
  }

  wss.on('connection', (ws, req) => {
    const slot = jugadores.indexOf(null);
    if (slot === -1) {
      enviar(ws, { type: 'full' });
      ws.close();
      return;
    }
    jugadores[slot] = ws;
    ws.slot = slot;
    console.log(`[+] Jugador ${slot + 1} conectado desde ${req.socket.remoteAddress}`);
    difundir();

    ws.on('message', (data) => {
      let msg;
      try { msg = JSON.parse(data.toString()); } catch (e) { return enviar(ws, { type: 'error', msg: 'Mensaje inválido.' }); }
      if (!msg || typeof msg.type !== 'string') return enviar(ws, { type: 'error', msg: 'Mensaje inválido.' });

      if (msg.type === 'move') {
        if (conectados() < 2) return enviar(ws, { type: 'error', msg: 'Esperando al otro jugador.' });
        const r = jugar(partida, ws.slot, msg.i);
        if (!r.ok) return enviar(ws, { type: 'error', msg: r.error });
        difundir();
      } else if (msg.type === 'restart') {
        if (partida.estado === 'jugando') return enviar(ws, { type: 'error', msg: 'La partida aún no termina.' });
        partida = nuevaPartida();
        difundir();
      }
    });

    ws.on('close', () => {
      if (jugadores[ws.slot] === ws) jugadores[ws.slot] = null;
      console.log(`[-] Jugador ${ws.slot + 1} desconectado`);
      if (conectados() === 0) partida = nuevaPartida(); // sala vacia: partida limpia
      else difundir();
    });
  });

  return server;
}

function direccionesLAN() {
  const out = [];
  for (const lista of Object.values(os.networkInterfaces()))
    for (const n of lista || []) if (n.family === 'IPv4' && !n.internal) out.push(n.address);
  return out;
}

if (require.main === module) {
  crearServidor().listen(PORT, '0.0.0.0', () => {
    console.log('TicTacToe 3D en línea');
    console.log(`  Local:  http://localhost:${PORT}`);
    direccionesLAN().forEach((ip) => console.log(`  LAN:    http://${ip}:${PORT}`));
    console.log('Ctrl+C para detener.');
  }).on('error', (e) => {
    if (e.code === 'EADDRINUSE') console.error(`El puerto ${PORT} ya está en uso. Usa otro: PORT=3001 npm start`);
    else console.error(e);
    process.exit(1);
  });
}

module.exports = { crearServidor };
