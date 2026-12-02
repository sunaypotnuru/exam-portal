@echo off
setlocal EnableExtensions
title UAI Lab Examinations - Build Security Agent Executable
color 0a
cd /d "%~dp0"

:: =============================================================================
:: UAI LAB EXAMINATIONS - STANDALONE AGENT BUILDER (v1.0)
:: -----------------------------------------------------------------------------
:: Compiles client_agent\proctor_agent.py into a self-contained, dependency-free
:: Windows PE executable: client_agent\dist\exam_proctor_agent.exe
:: =============================================================================

echo ===============================================================================
echo     UAI LAB EXAMINATIONS - SECURITY AGENT EXECUTABLE BUILDER
echo ===============================================================================
echo.

:: 1. Verify Python availability
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python 3 is required on this build workstation.
    pause
    exit /b 1
)

:: 2. Upgrade pip and install/verify PyInstaller
echo [1/5] Checking PyInstaller installation...
python -m PyInstaller --version >nul 2>&1
if %errorlevel% neq 0 (
    python -m pip install --upgrade pyinstaller >nul 2>&1
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install or verify PyInstaller via pip.
        pause
        exit /b 1
    )
)

:: 3. Prepare paths and clean stale build artifacts
echo [2/5] Initializing build environment...
set "DIST_DIR=%~dp0client_agent\dist"
set "BUILD_DIR=%TEMP%\uai_agent_build_%RANDOM%"
set "SPEC_DIR=%TEMP%\uai_agent_spec_%RANDOM%"

if not exist "%DIST_DIR%" mkdir "%DIST_DIR%"
if exist "%BUILD_DIR%" rmdir /s /q "%BUILD_DIR%" >nul 2>&1
if exist "%SPEC_DIR%" rmdir /s /q "%SPEC_DIR%" >nul 2>&1
mkdir "%BUILD_DIR%" >nul 2>&1
mkdir "%SPEC_DIR%" >nul 2>&1

:: 4. Resolve application icon if present
set "ICON_PARAM="
if exist "%~dp0client_agent\icon.ico" set "ICON_PARAM=--icon="%~dp0client_agent\icon.ico""
if not defined ICON_PARAM if exist "%~dp0client_agent\app.ico" set "ICON_PARAM=--icon="%~dp0client_agent\app.ico""

:: 5. Compile executable with complete hidden import dependency graph
echo [3/5] Packaging standalone executable with PyInstaller...
python -m PyInstaller ^
    --noconfirm ^
    --clean ^
    --onefile ^
    --noconsole ^
    --name "exam_proctor_agent" ^
    --distpath "%DIST_DIR%" ^
    --workpath "%BUILD_DIR%" ^
    --specpath "%SPEC_DIR%" ^
    --hidden-import ctypes ^
    --hidden-import ctypes.wintypes ^
    --hidden-import winreg ^
    --hidden-import uuid ^
    --hidden-import urllib ^
    --hidden-import urllib.request ^
    --hidden-import urllib.parse ^
    --hidden-import urllib.error ^
    --hidden-import ssl ^
    --hidden-import json ^
    --hidden-import subprocess ^
    --hidden-import threading ^
    --hidden-import socket ^
    --hidden-import platform ^
    --hidden-import getpass ^
    --hidden-import argparse ^
    --hidden-import signal ^
    --hidden-import atexit ^
    --hidden-import collections ^
    --hidden-import time ^
    --hidden-import queue ^
    --hidden-import secrets ^
    --hidden-import psutil ^
    --exclude-module cv2 ^
    --exclude-module numpy ^
    --exclude-module scipy ^
    --exclude-module pandas ^
    --exclude-module matplotlib ^
    --exclude-module tkinter ^
    --exclude-module torch ^
    %ICON_PARAM% ^
    "%~dp0client_agent\proctor_agent.py"

if %errorlevel% neq 0 (
    echo [ERROR] Compilation failed. Review the PyInstaller traceback above.
    if exist "%BUILD_DIR%" rmdir /s /q "%BUILD_DIR%" >nul 2>&1
    if exist "%SPEC_DIR%" rmdir /s /q "%SPEC_DIR%" >nul 2>&1
    if /i not "%~1"=="--no-pause" pause
    exit /b 1
)

:: 6. Validate generated PE binary integrity
echo [4/5] Verifying binary integrity...
if not exist "%DIST_DIR%\exam_proctor_agent.exe" (
    echo [ERROR] Target binary was not generated: %DIST_DIR%\exam_proctor_agent.exe
    if /i not "%~1"=="--no-pause" pause
    exit /b 1
)

for %%F in ("%DIST_DIR%\exam_proctor_agent.exe") do (
    if %%~zF lss 1000000 (
        echo [ERROR] Compiled binary size [%%~zF bytes] is below the 1MB sanity threshold.
        if /i not "%~1"=="--no-pause" pause
        exit /b 1
    )
    echo [VALIDATION] Binary size verified: %%~zF bytes.
)

:: 7. Purge temporary compilation scratch spaces
echo [5/5] Purging scratch spaces...
if exist "%BUILD_DIR%" rmdir /s /q "%BUILD_DIR%" >nul 2>&1
if exist "%SPEC_DIR%" rmdir /s /q "%SPEC_DIR%" >nul 2>&1

echo.
echo ===============================================================================
echo [SUCCESS] exam_proctor_agent.exe built successfully.
echo           Output Path: client_agent\dist\exam_proctor_agent.exe
echo           The exam server will serve this binary immediately without Docker rebuild.
echo ===============================================================================
echo.
if /i "%~1"=="--no-pause" goto :skip_pause
pause
:skip_pause
endlocal
