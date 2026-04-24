@echo off
cd /d "%~dp0"

if not exist "C:\Users\Joseph\Documents\Codex\cloudflared.exe" (
    echo cloudflared.exe was not found at:
    echo C:\Users\Joseph\Documents\Codex\cloudflared.exe
    echo.
    echo Download it, then run this file again.
    pause
    exit /b 1
)

echo Starting temporary public tunnel for http://127.0.0.1:8000
"C:\Users\Joseph\Documents\Codex\cloudflared.exe" tunnel --url http://127.0.0.1:8000
