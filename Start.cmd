@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo 请安装 Python 3.10 或更高版本，然后重新打开此文件。
  echo Install Python 3.10 or newer, then open this file again.
  pause
  exit /b 1
)
python -c "import requests, PIL" >nul 2>nul
if errorlevel 1 (
  echo 正在安装依赖。 Installing dependencies.
  python -m pip install -r requirements.txt
  if errorlevel 1 (
    echo 依赖安装失败。 Could not install the required packages.
    pause
    exit /b 1
  )
)
python studio.py --open
if errorlevel 1 (
  echo 工作台启动失败。 Could not start NB3-Studio.
  pause
  exit /b 1
)
