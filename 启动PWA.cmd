@echo off
setlocal
cd /d "%~dp0"
python -B tools\pwa.py
if errorlevel 1 pause
