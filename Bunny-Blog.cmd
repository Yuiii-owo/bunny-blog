@echo off
cd /d "%~dp0"
echo Bunny Blog   http://127.0.0.1:8870/
echo Studio       http://127.0.0.1:8870/admin/
call npm start
if errorlevel 1 pause
