@echo off
echo Starting Docker containers with new frontend...
cd /d "%~dp0"
docker-compose up -d
echo.
echo Waiting for containers to be healthy...
timeout /t 15 /nobreak
echo.
docker ps
echo.
echo Done! Open http://localhost:8000/student in your browser
echo Press Ctrl+F5 to hard refresh and see the blue theme
pause
