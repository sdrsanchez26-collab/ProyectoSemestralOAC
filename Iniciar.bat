@echo off
chcp 65001 >nul
cd /d "%~dp0"
title TicTacToe 3D - Servidor
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js.
  echo Instalalo desde https://nodejs.org ^(version 18 o superior^) y vuelve a abrir este archivo.
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Instalando dependencias, un momento...
  call npm install
)
echo.
echo  TicTacToe 3D - se abriran 2 pestanas del navegador:
echo  la primera es el Jugador 1 ^(X^) y la segunda el Jugador 2 ^(O^).
echo  Para jugar desde otro equipo, cierra la segunda pestana y abre la
echo  direccion LAN o WAN en el otro equipo.
echo.
echo  DEJA ESTA VENTANA ABIERTA mientras se juega.
echo  Para detener el servidor: Ctrl + C.
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start "" http://localhost:3000 & timeout /t 1 /nobreak >nul & start "" http://localhost:3000"
node server.js
echo.
pause
