var botones = [], ws = null, estado = null, reintento = null;
var ultima = null, hover = null;
var msgEl = document.getElementById('msg');
var escena = document.getElementById('escena');
var cont = document.getElementById('capas');


function coords(i){ return { z: Math.floor(i / 16), y: Math.floor((i % 16) / 4), x: i % 4 }; }

function crearTablero(){
  // La capa Z=3 queda primero (arriba a la izquierda)
  for (var z = 3; z >= 0; z--) {
    var capa = document.createElement('div'); capa.className = 'capa';
    capa.style.setProperty('--z', z);
    var h = document.createElement('h2'); h.textContent = 'Z = ' + z; capa.appendChild(h);
    var g = document.createElement('div'); g.className = 'grid';
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
      var i = z * 16 + y * 4 + x;
      var b = document.createElement('button'); b.className = 'c';
      b.setAttribute('aria-label', 'X ' + x + ', Y ' + y + ', Z ' + z);
      b.addEventListener('click', (function(i){ return function(){ clic(i); }; })(i));
      b.addEventListener('mouseenter', (function(i){ return function(){ resaltar(i); }; })(i));
      b.addEventListener('focus', (function(i){ return function(){ resaltar(i); }; })(i));
      b.addEventListener('mouseleave', function(){ resaltar(null); });
      botones[i] = b; g.appendChild(b);
    }
    capa.appendChild(g); cont.appendChild(capa);
  }
}

// Resalta la "columna" (mismo X, Y en las 4 capas) y muestra las coordenadas
function resaltar(i){
  hover = i;
  var col = i === null ? null : i % 16;
  for (var q = 0; q < cont.children.length; q++) cont.children[q].classList.remove('activa');
  if (i !== null) cont.children[3 - coords(i).z].classList.add('activa');
  for (var k = 0; k < 64; k++) botones[k].classList.toggle('col', col !== null && k % 16 === col);
  if (i !== null) {
    var c = coords(i);
    document.getElementById('coord').textContent = 'X=' + c.x + '  Y=' + c.y + '  Z=' + c.z;
  }
}

function clic(i){
  resaltar(i);
  var bt = botones[i]; bt.classList.add('pulso'); setTimeout(function(){ bt.classList.remove('pulso'); }, 500);
  if (!ws || ws.readyState !== 1) { msgEl.textContent = 'Sin conexión con el servidor.'; return; }
  ws.send(JSON.stringify({ type: 'move', i: i }));
}

function nombre(j){ return 'Jugador ' + (j + 1) + ' (' + (j === 0 ? 'X' : 'O') + ')'; }

function pintar(s){
  // La jugada nueva es la casilla que antes estaba vacía y ahora no
  var previo = estado;
  ultima = null;
  if (estado) for (var k = 0; k < 64; k++) if (estado.tablero[k] === null && s.tablero[k] !== null) ultima = k;
  estado = s;
  for (var i = 0; i < 64; i++) {
    var v = s.tablero[i], b = botones[i];
    b.className = 'c' + (v === 0 ? ' x' : v === 1 ? ' o' : '') + (i === ultima ? ' ult' : '');
    b.textContent = v === 0 ? 'X' : v === 1 ? 'O' : '';
  }
  if (ultima !== null) { botones[ultima].classList.add('nueva'); beep(s.tablero[ultima] === 0 ? 523 : 392, 0.18, 'triangle'); }
  if (s.linea) s.linea.forEach(function(k){ botones[k].classList.remove('ult'); botones[k].classList.add('win'); });
  actualizarMarcador(s);
  if (s.estado === 'ganada' && (!previo || previo.estado !== 'ganada')) finDePartida(s);
  if (hover !== null) resaltar(hover);

  var rol = document.getElementById('rol');
  rol.textContent = 'Eres el ' + nombre(s.you);
  rol.className = s.you === 0 ? 'x' : 'o';
  document.getElementById('conn').textContent = 'Jugadores conectados: ' + s.conectados + ' de 2';
  var turno = document.getElementById('turno');
  document.body.dataset.fin = s.estado === 'jugando' ? '' : s.estado;
  if (s.estado === 'jugando') {
    var esperando = s.conectados < 2;
    turno.textContent = esperando ? '' : (s.turno === s.you ? 'Tu turno' : 'Turno del rival');
    document.body.dataset.turno = esperando ? '' : (s.turno === s.you ? 'mio' : 'rival');
    msgEl.textContent = esperando ? 'Esperando al otro jugador…' : '';
  } else if (s.estado === 'ganada') {
    turno.textContent = ''; document.body.dataset.turno = '';
    msgEl.textContent = s.ganador === s.you ? '¡Ganaste!' : 'Ganó el ' + nombre(s.ganador);
  } else {
    turno.textContent = ''; document.body.dataset.turno = '';
    msgEl.textContent = 'Empate';
  }
  document.getElementById('reiniciar').disabled = s.estado === 'jugando';
}

function conectar(){
  var proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
  ws = new WebSocket(proto + location.host);
  ws.onopen = function(){ document.getElementById('rol').textContent = 'Conectado'; };
  ws.onmessage = function(e){
    var m = JSON.parse(e.data);
    if (m.type === 'state') pintar(m);
    else if (m.type === 'error') { msgEl.textContent = m.msg; sacudir(); }
    else if (m.type === 'full') {
      document.getElementById('rol').textContent = 'Sala llena';
      msgEl.textContent = 'Ya hay dos jugadores en la partida.';
      ws.onclose = null;
    }
  };
  ws.onclose = function(){
    document.getElementById('rol').textContent = 'Desconectado';
    document.getElementById('rol').className = '';
    document.getElementById('turno').textContent = '';
    document.body.dataset.turno = '';
    msgEl.textContent = 'Conexión perdida. Reintentando…';
    document.getElementById('reiniciar').disabled = true;
    clearTimeout(reintento);
    reintento = setTimeout(conectar, 2000);
  };
}

document.getElementById('reiniciar').onclick = function(){
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'restart' }));
};

/* ---------- Vista de capas ---------- */
document.getElementById('ayuda').textContent = 'Cada cuadro es una capa Z. Al pasar el cursor sobre una casilla se resalta su columna en las 4 capas. El anillo marca la última jugada.';

/* ---------- Extras de interactividad ---------- */
var audio = null, sonidoOn = false;
function beep(f, d, tipo){
  if (!sonidoOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = tipo || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
var sonidoBtn = document.getElementById('sonido');
function ponerSonido(v){
  sonidoOn = v; sonidoBtn.setAttribute('aria-pressed', v); sonidoBtn.textContent = 'Sonido: ' + (v ? 'sí' : 'no');
  try { localStorage.setItem('ttt3d-sonido', v ? '1' : '0'); } catch (e) {}
  if (v) beep(660, 0.12, 'triangle');
}
sonidoBtn.onclick = function(){ ponerSonido(!sonidoOn); };
try { if (localStorage.getItem('ttt3d-sonido') === '1') { sonidoOn = true; sonidoBtn.setAttribute('aria-pressed', 'true'); sonidoBtn.textContent = 'Sonido: sí'; } } catch (e) {}

function actualizarMarcador(s){
  var n = [0, 0];
  for (var k = 0; k < 64; k++) if (s.tablero[k] !== null) n[s.tablero[k]]++;
  document.getElementById('nx').textContent = n[0]; document.getElementById('no').textContent = n[1];
  var juega = s.estado === 'jugando' && s.conectados === 2;
  var cx = document.getElementById('chipx'), co = document.getElementById('chipo');
  cx.classList.toggle('turno', juega && s.turno === 0); co.classList.toggle('turno', juega && s.turno === 1);
  cx.classList.toggle('yo', s.you === 0); co.classList.toggle('yo', s.you === 1);
  cx.classList.toggle('gana', s.estado === 'ganada' && s.ganador === 0); co.classList.toggle('gana', s.estado === 'ganada' && s.ganador === 1);
  document.body.dataset.yo = s.you === 0 ? 'x' : 'o';
}

function sacudir(){
  var b = hover !== null ? botones[hover] : null; if (!b) return;
  b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
  setTimeout(function(){ b.classList.remove('no'); }, 450);
}

// Confeti ligero al terminar la partida
var cvs = document.getElementById('confeti'), ctx = cvs.getContext('2d'), parts = [], anim = null;
function finDePartida(s){
  var gane = s.ganador === s.you;
  if (gane) { [523, 659, 784, 1047].forEach(function(f, k){ setTimeout(function(){ beep(f, 0.22, 'triangle'); }, k * 120); }); }
  else beep(220, 0.4, 'sawtooth');
  if (!gane || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  cvs.width = innerWidth; cvs.height = innerHeight;
  var cols = ['#58c98b', '#c8f2da', '#2f9e63', '#ffffff', '#8fe0b3'];
  for (var k = 0; k < 140; k++) parts.push({ x: innerWidth / 2, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 3, r: Math.random() * 6 + 3, c: cols[k % 5], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, vida: 1 });
  if (!anim) anim = requestAnimationFrame(paso);
}
function paso(){
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  parts = parts.filter(function(p){ return p.vida > 0 && p.y < cvs.height + 20; });
  parts.forEach(function(p){
    p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.a += p.va; p.vx *= 0.99; p.vida -= 0.006;
    ctx.save(); ctx.globalAlpha = Math.max(p.vida, 0); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
  });
  anim = parts.length ? requestAnimationFrame(paso) : null;
  if (!anim) ctx.clearRect(0, 0, cvs.width, cvs.height);
}

crearTablero();
conectar();
