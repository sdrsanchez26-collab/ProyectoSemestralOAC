# TicTacToe 3D en línea (4×4×4) — LAN y WAN
Tres en raya 3D para dos jugadores (Node.js + WebSocket). Gana quien haga 4 en línea en el cubo de 4×4×4.

## Ejecución local (2 pestañas)
Requisitos: Node.js 18+ (`node --version`) y un navegador.

```
npm install
npm start
```

Abrir `http://localhost:3000` en **dos pestañas** (con `Iniciar.bat` ya se abren solas): la primera es el Jugador 1 (X) y la segunda el Jugador 2 (O).
Dejar la terminal abierta mientras se juega (`Ctrl + C` para detener).

- **Windows:** doble clic en `Iniciar.bat` hace todo lo anterior (no hace falta abrir terminal ni `npm start`).
- Si Windows muestra un aviso de seguridad al abrir `Iniciar.bat` (archivo sin firma), pulsar **Ejecutar**.
- No abrir `index.html` como archivo ni con Live Server: mostrará «Sin conexión con el servidor».

## Guion de pruebas (≈5 min)
| # | Qué hacer | Resultado esperado |
|---|-----------|--------------------|
| 1 | Abrir las dos pestañas | «Jugadores conectados: 2 de 2»; pestaña 1 = X, pestaña 2 = O |
| 2 | Abrir una tercera pestaña | «Sala llena» (cerrarla) |
| 3 | Jugador 1 hace clic en la capa **Z = 0**, fila de arriba, primera casilla | La ficha aparece al instante en ambas pestañas; turno del Jugador 2 |
| 4 | (a) Jugador 1 intenta jugar otra vez; (b) Jugador 2 hace clic en la casilla ocupada | Ambas rechazadas: la casilla se sacude y no cuenta |
| 5 | **Victoria:** seguir en Z = 0, J2 empieza: J2 (col.1, fila 2), J1 (col.2, fila 1), J2 (col.2, fila 2), J1 (col.3, fila 1), J2 (col.3, fila 2), J1 (col.4, fila 1) | 4 fichas blancas en la fila de arriba, marcador del ganador resaltado y confeti |
| 6 | Pulsar «Reiniciar partida» | Tablero vacío, sin reiniciar el servidor |
| 7 | Cerrar una pestaña y reabrir `http://localhost:3000` | La otra pestaña avisa y queda en pausa; al volver recupera su lugar |

El empate (64 casillas llenas) es largo de reproducir a mano; está en `Documentacion_TicTacToe3D.docx` (Prueba 8), que también trae capturas de cada paso.

## Prueba LAN (misma red)
1. En el anfitrión, tener el servidor en marcha (`Iniciar.bat` o `npm start`) y anotar la dirección `LAN: http://<IP>:3000` que imprime.
2. Permitir el puerto TCP 3000 en el firewall (Windows: «Permitir acceso» en redes privadas).
3. El anfitrión abre `http://localhost:3000` (Jugador 1).
4. Otro equipo en la **misma red** abre `http://<IP>:3000` (Jugador 2).
5. Repetir las pruebas 3 a 6 del guion.

## Prueba WAN (redes diferentes) — Cloudflare Tunnel
Servicio: Cloudflare Tunnel (`cloudflared`, «quick tunnel», versión usada 2026.11.2). Sin cuenta ni abrir puertos en el router; soporta WebSocket.
Docs: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/

1. Instalar: Windows `winget install --id Cloudflare.cloudflared`, Mac `brew install cloudflared`. Comprobar: `cloudflared --version`.
2. Servidor en marcha: si usaste `Iniciar.bat` ya lo está (no hay que hacer nada); si no, `npm start`.
3. Abrir **una terminal nueva** y ejecutar `cloudflared tunnel --url http://localhost:3000` → imprime `https://algo-aleatorio.trycloudflare.com`.
4. El anfitrión abre esa dirección (Jugador 1). El segundo jugador la abre **desde otra red** (p. ej. datos móviles) (Jugador 2).
5. Repetir las pruebas 3 a 6. Al terminar, `Ctrl + C` en la terminal de `cloudflared` y en la ventana del servidor (el túnel es público mientras esté abierto).

## Pruebas automáticas
```
npm test
```

Debe terminar con `Todas las pruebas pasaron.` (76 líneas ganadoras, jugadores, sala llena, turno, casilla ocupada, sincronización, victoria, reinicio y desconexión).

## Problemas comunes
- **«Sin conexión con el servidor»:** abrir `http://localhost:3000` con `npm start` activo.
- **`EADDRINUSE` (puerto ocupado):** `PORT=3001 npm start` (Windows CMD: `set PORT=3001 && npm start`) y usar 3001 también en `cloudflared`.
- **LAN no conecta:** firewall del anfitrión o redes distintas (Wi-Fi de invitados).
- **`trycloudflare.com` dejó de funcionar:** la dirección cambia en cada inicio; volver a ejecutar el comando.
- **Diseño viejo:** `Ctrl + F5`.