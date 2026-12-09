@echo off
echo ========================================
echo   DATABASE KEEP-ALIVE SERVICE
echo ========================================
echo.
echo This keeps your Supabase database awake
echo Leave this window open while developing
echo.
echo Press Ctrl+C to stop
echo ========================================
echo.

cd /d "%~dp0backend"
call ..\venv\Scripts\activate.bat
python keep_alive_service.py

pause
