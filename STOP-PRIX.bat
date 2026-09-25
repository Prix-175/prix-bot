@echo off
cd /d "%~dp0"
docker compose stop api bot postgres redis
echo Prix stopped. Database volumes were preserved.
pause
