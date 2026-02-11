@echo off
REM Glanz Admin - run on Android or iOS
REM Usage: run.bat [android|ios]
REM From repo root: apps\glanz-admin\scripts\run.bat android
REM From glanz-admin: scripts\run.bat android

set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%.."

echo Getting dependencies...
call flutter pub get
if errorlevel 1 exit /b 1

if "%~1"=="" (
  echo Running on default device...
  call flutter run
) else if "%~1"=="android" (
  echo Running on Android...
  call flutter run -d android
) else if "%~1"=="ios" (
  echo Running on iOS...
  call flutter run -d ios
) else (
  echo Usage: run.bat [android^|ios]
  echo No device specified - listing devices...
  call flutter devices
  exit /b 1
)
