@echo off
title UAI Lab Examinations - Build the security agent .exe
cd /d "%~dp0"
rem Run this ONCE on any Windows PC that has Python 3 (not on the student PCs).
rem Result: client_agent\dist\uai_proctor_agent.exe - served by the exam server automatically;
rem student PCs then need neither Python nor any install.
where python >nul 2>&1 || (echo [ERROR] Python 3 is required on THIS PC to build the exe. & pause & exit /b 1)
python -m pip install --upgrade pyinstaller || (echo [ERROR] Could not install PyInstaller. & pause & exit /b 1)
if not exist "client_agent\dist" mkdir "client_agent\dist"
python -m PyInstaller --noconfirm --clean --onefile --console --name uai_proctor_agent ^
    --distpath "client_agent\dist" --workpath "%TEMP%\uai_agent_build" --specpath "%TEMP%\uai_agent_build" ^
    "client_agent\proctor_agent.py"
if errorlevel 1 (echo [ERROR] Build failed - see the messages above. & pause & exit /b 1)
echo.
echo [DONE] client_agent\dist\uai_proctor_agent.exe built.
echo        The server picks it up immediately (no Docker rebuild). Test it with:
echo        client_agent\dist\uai_proctor_agent.exe --help
pause
