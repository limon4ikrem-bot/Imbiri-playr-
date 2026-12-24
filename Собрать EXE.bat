@echo off
chcp 65001 >nul
title Сборка Imbiri.exe

echo ========================================
echo   Сборка Windows-приложения Imbiri (.exe)
echo ========================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [!] Не найден Node.js.
  echo Скачайте LTS-версию с https://nodejs.org и запустите этот файл снова.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Установка зависимостей проекта...
  call npm install
  if %errorlevel% neq 0 (
    echo [!] Ошибка при установке зависимостей.
    pause
    exit /b 1
  )
)

echo [2/3] Проверка Electron и electron-builder...
call npm ls electron >nul 2>nul
if %errorlevel% neq 0 (
  call npm install --no-save electron electron-builder
  if %errorlevel% neq 0 (
    echo [!] Не удалось установить electron / electron-builder.
    pause
    exit /b 1
  )
)

echo [3/3] Сборка Imbiri Setup.exe и Imbiri Portable.exe...
call npm run build:win
if %errorlevel% neq 0 (
  echo [!] Ошибка сборки.
  pause
  exit /b 1
)

echo.
echo Готово! Открываю папку release\ ...
start "" "release"
pause
