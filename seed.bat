@echo off
cd /d "%~dp0"
npm.cmd run seed -- --force
pause
