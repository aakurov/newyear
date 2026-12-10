@echo off
setlocal

set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" (
    echo Google Chrome was not found.
    pause
    exit /b 1
)

set "TV_URL=https://fgis-tp-hunt.onrender.com/host"
if /i "%~1"=="local" set "TV_URL=http://127.0.0.1:3000/host"
start "" "%CHROME%" --user-data-dir="%LOCALAPPDATA%\FGIS-TV-Chrome" --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check --app="%TV_URL%"
