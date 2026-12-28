@echo off
setlocal
cd /d "%~dp0"
python -B tools\phone.py
if errorlevel 1 pause
