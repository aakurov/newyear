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

start "" "%CHROME%" --user-data-dir="%LOCALAPPDATA%\FGIS-TV-Chrome" --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check --app="https://fgis-tp-hunt.onrender.com/host"
