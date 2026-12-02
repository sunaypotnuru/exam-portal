@echo off
echo ============================================
echo ExamProctor v1 - GPU-Enabled Deployment
echo ============================================
echo.
echo Checking NVIDIA GPU availability...
nvidia-smi >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: NVIDIA GPU or drivers not detected
    echo Please install NVIDIA drivers and NVIDIA Container Toolkit
    echo See docs/GPU_SETUP_GUIDE.md for instructions
    pause
    exit /b 1
)

echo GPU detected successfully!
echo.
echo Starting containers with GPU support...
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================
    echo Server started with GPU acceleration!
    echo Faculty Portal: http://localhost:8080/
    echo ============================================
) else (
    echo.
    echo ERROR: Failed to start containers
    echo Check Docker logs: docker compose logs
)

pause
