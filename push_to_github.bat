@echo off
title UAI Lab Examinations - Push to GitHub
cd /d "%~dp0"

git --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Git for Windows is not installed. Please install Git and try again.
    pause
    exit /b 1
)

git config --global --add safe.directory "%CD:\=/%"

set "COMMIT_MSG=%~1"
if "%COMMIT_MSG%"=="" set "COMMIT_MSG=Update UAI Lab Examinations"

echo Staging all changes...
git add -A

echo Committing changes...
git commit -m "%COMMIT_MSG%" >nul 2>&1

git remote get-url origin >nul 2>&1
if errorlevel 1 (
    git remote add origin https://github.com/sunaypotnuru/exam-portal.git
)

git branch -M main
echo Pushing to https://github.com/sunaypotnuru/exam-portal (a GitHub sign-in window may appear)...
git push -u origin main
if errorlevel 1 (
    echo.
    echo [INFO] If the GitHub repository already has conflicting commits, run:
    echo   git pull --rebase origin main
    echo Then run push_to_github.bat again.
)
pause
