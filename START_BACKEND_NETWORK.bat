@echo off
echo ========================================
echo   OILPRO BACKEND - NETWORK MODE
echo ========================================
echo.
echo Starting backend accessible from network...
echo Other devices can connect using your IP
echo.
echo Getting your IP address...
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set IP=%%a
    goto :found
)
:found
echo.
echo ========================================
echo   YOUR IP ADDRESS: %IP%
echo ========================================
echo.
echo Access from other devices:
echo   http://%IP%:8000/login.html
echo.
echo Press Ctrl+C to stop server
echo ========================================
echo.

cd /d "%~dp0backend"
call ..\venv\Scripts\activate.bat
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

pause
