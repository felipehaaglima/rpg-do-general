@echo off
cd /d "%~dp0"
echo RPG do General - servidor local
echo.
echo No PC:      http://localhost:5173
echo No celular: http://IP-DO-PC:5173  ou  http://[SEU-IPV6]:5173
echo.
echo Para descobrir o IP do PC, rode ipconfig em outro terminal.
echo Feche com Ctrl+C quando terminar.
echo.
python -m http.server 5173 --bind ::
pause
