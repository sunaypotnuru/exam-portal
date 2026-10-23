@echo off
title UAI Lab Examinations - Push to GitHub
cd /d "%~dp0"
git --version >nul 2>&1 || (echo [ERROR] Git for Windows is not installed. & pause & exit /b 1)
git config --global --add safe.directory "%CD:\=/%"
git add -A
git commit -m "Update UAI Lab Examinations" >nul 2>&1
git remote get-url origin >nul 2>&1 || git remote add origin https://github.com/sunaypotnuru/exam-portal.git
git branch -M main
echo Pushing to https://github.com/sunaypotnuru/exam-portal (a GitHub sign-in window may appear)...
git push -u origin main
if errorlevel 1 (
    echo.
    echo [INFO] If the GitHub repo already has a README commit, run:  git pull --rebase origin main  then run this file again.
)
pause
