@echo off
title SenEcole CSU - Plateforme Scolaire & Carte CMU-Eleves
echo ============================================================
echo   SenEcole CSU (Ville de Dakar / UDMSDK / MSDD / SenMutuelles)
echo ============================================================
cd /d "%~dp0backend"
echo Demarrage du serveur sur http://localhost:4100 ...
start "" http://localhost:4100
node server.js
pause
