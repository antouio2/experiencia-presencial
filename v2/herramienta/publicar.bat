@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Preparando los datos...
python publicar_datos.py
if errorlevel 1 (echo. & echo Algo fallo. Revise el mensaje de arriba. & pause & exit /b 1)
echo.
echo Publicando en GitHub...
cd /d "%~dp0..\.."
git add v2/datos
git commit -m "Datos actualizados" 
git push
echo.
echo Listo. En 1 o 2 minutos los tableros muestran lo nuevo.
pause
