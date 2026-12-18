@echo off
cd /d "%~dp0"
if not exist node_modules\@supabase\supabase-js (
  echo Installing or updating Waves dependencies for Supabase authentication...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection, Node.js 22+, and npm output above.
    pause
    exit /b 1
  )
)
echo Starting Waves locally...
call npm run dev
pause
