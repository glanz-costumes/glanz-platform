@echo off
setlocal enabledelayedexpansion
REM Run Glanz Admin with credentials from .env
REM Usage: run_with_env.bat [android|ios]

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%.."

if not exist ".env" (
  echo No .env found. Copy .env.example to .env and add your credentials.
  echo See ENV_SETUP.md for where to copy from.
  exit /b 1
)

set "DEFINES="
for /f "usebackq eol=# tokens=1,* delims==" %%a in (".env") do (
  set "key=%%a"
  set "key=!key: =!"
  set "val=%%b"
  if "!key!"=="SUPABASE_URL" set "DEFINES=!DEFINES! --dart-define=SUPABASE_URL=%%b"
  if "!key!"=="SUPABASE_ANON_KEY" set "DEFINES=!DEFINES! --dart-define=SUPABASE_ANON_KEY=%%b"
)

echo Getting dependencies...
call flutter pub get
if errorlevel 1 exit /b 1

set "DEVICE=%~1"
if "%DEVICE%"=="" set "DEVICE=android"

echo Running on %DEVICE% with .env credentials...
if "%DEVICE%"=="android" (
  call flutter run -d android !DEFINES!
) else if "%DEVICE%"=="ios" (
  call flutter run -d ios !DEFINES!
) else (
  echo Usage: run_with_env.bat [android^|ios]
  exit /b 1
)
