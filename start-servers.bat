@echo off
title Trainer Management System - Server Launcher
color 0A

echo ============================================
echo   Trainer Management System - Server Starter
echo ============================================
echo.

echo [INFO] Checking for existing Node processes...
taskkill /f /im node.exe >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Stopped existing Node processes.
) else (
    echo [OK] No existing Node processes found.
)
timeout /t 2 /nobreak >nul

echo.
echo [INFO] Checking PostgreSQL service...
sc query postgresql-x64-16 | find "RUNNING" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] PostgreSQL is running.
) else (
    echo [WARN] PostgreSQL service not found or not running.
    echo [INFO] Trying to start PostgreSQL...
    net start postgresql-x64-16 >nul 2>&1
    if %errorlevel% equ 0 (
        echo [OK] PostgreSQL started.
    ) else (
        echo [ERROR] Could not start PostgreSQL. Please start it manually.
        pause
        exit /b 1
    )
)

echo.
echo [INFO] Starting Backend Server (NestJS on port 4000)...
start "TMS Backend" cmd /k "cd /d K:\Curicullum\backend && npm run start:dev"

echo [INFO] Waiting for backend to initialize...
timeout /t 10 /nobreak >nul

echo.
echo [INFO] Starting Frontend Server (Next.js on port 3000)...
start "TMS Frontend" cmd /k "cd /d K:\Curicullum\frontend && npm run dev"

echo [INFO] Waiting for frontend to initialize...
timeout /t 8 /nobreak >nul

echo.
echo ============================================
echo   All servers started successfully!
echo ============================================
echo.
echo   Backend  : http://localhost:4000
echo   API Docs : http://localhost:4000/api/docs
echo   Frontend : http://localhost:3000
echo.
echo   Admin    : admin@school.com / Admin@123
echo   Trainer  : trainer@school.com / Trainer@123
echo.
echo   - Backend runs in "TMS Backend" window
echo   - Frontend runs in "TMS Frontend" window
echo   - Close those windows to stop the servers
echo.
pause
