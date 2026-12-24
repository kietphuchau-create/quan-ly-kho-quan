@echo off
title Quan Ly Kho Quan - Nhap Quay & Kiem Ton (Vite Dev Server)
cd /d "%~dp0"

if not exist "node_modules" (
  echo Dang cai dat cac goi phu thuoc...
  call npm install
)

echo Dang khoi dong may chu web...
call npm run dev -- --open
pause
