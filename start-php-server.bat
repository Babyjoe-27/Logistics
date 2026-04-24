@echo off
cd /d "%~dp0"
echo Starting Empire Freight Logistics on http://localhost:8000
if exist "C:\xampp\php\php.exe" (
    "C:\xampp\php\php.exe" -S localhost:8000
) else (
    php -S localhost:8000
)
