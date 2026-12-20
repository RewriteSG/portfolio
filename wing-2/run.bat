@echo off
setlocal
cd /d "%~dp0.."
py -m http.server 4186 --bind 127.0.0.1
endlocal
