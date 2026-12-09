@echo off
echo ========================================
echo   OILPRO - START ALL SERVICES
echo ========================================
echo.
echo This will start:
echo   1. Keep-Alive Service (prevents DB sleep)
echo   2. Backend Server (network accessible)
echo.
echo Two terminal windows will open.
echo Keep both running while using the system.
echo.
pause

start "OilPro - Keep-Alive Service" cmd /k "cd /d "%~dp0backend" && call ..\venv\Scripts\activate.bat && python keep_alive_service.py"

timeout /t 2 /nobreak > nul

start "OilPro - Backend Server" cmd /k "cd /d "%~dp0backend" && call ..\venv\Scripts\activate.bat && uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

echo.
echo ========================================
echo   SERVICES STARTED!
echo ========================================
echo.
echo Two windows opened:
echo   - Keep-Alive Service (keeps DB awake)
echo   - Backend Server (port 8000)
echo.
echo Next steps:
echo   1. Find your IP address: ipconfig
echo   2. Open: http://YOUR_IP:8000/setup_network_access.html
echo   3. Configure backend URL
echo   4. Access from any device on same WiFi
echo.
pause
