@echo off
title ProofCart Webhook Test Console
cd /d "%~dp0"
echo Starting ProofCart local server at http://127.0.0.1:8787 ...
start "" "http://127.0.0.1:8787"
node server.js
pause
