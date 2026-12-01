@echo off
rem Avvio del pannello ArchimediaLAB su Windows: doppio clic su questo file.
cd /d "%~dp0"
title ArchimediaLAB - pannello
rem Node.js "portatile" dentro la cartella del sito (se presente)
if exist "%~dp0.node\node.exe" set "PATH=%~dp0.node;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js non e' installato. Scaricalo da https://nodejs.org ^(versione LTS^), installalo e riprova.
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Prima installazione dei componenti, attendi qualche minuto...
  call npm install --omit=dev
  if errorlevel 1 ( pause & exit /b 1 )
)
if not exist .env (
  call npm run configura
)
for /f "tokens=2 delims==" %%p in ('findstr /b "PORT=" .env') do set PORTA=%%p
if "%PORTA%"=="" set PORTA=3000
start "" "http://localhost:%PORTA%/admin"
echo.
echo Pannello avviato. Lascia aperta questa finestra mentre lavori; chiudila per spegnerlo.
echo.
call npm start
pause
