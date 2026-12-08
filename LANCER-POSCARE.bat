@echo off
setlocal
cd /d "%~dp0"

echo Checking MySQL on port 3306...
powershell -NoProfile -Command "$client = New-Object System.Net.Sockets.TcpClient; try { $client.Connect('127.0.0.1', 3306); exit 0 } catch { exit 1 } finally { $client.Dispose() }" >nul 2>&1
if errorlevel 1 (
    echo.
    echo MySQL is not running on port 3306.
    echo Open XAMPP or Laragon and click Start next to MySQL, then run this launcher again.
    echo.
    pause
    exit /b 1
)

echo Starting POS Care backend and frontend...
start "POS Care" /D "%~dp0" cmd /k "npm start"
timeout /t 4 /nobreak >nul
start "" "http://localhost:8081"
