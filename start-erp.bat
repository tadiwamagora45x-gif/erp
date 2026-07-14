@echo off
cd /d "C:\Users\xxass\Documents\ERP@mineazy"
set DATABASE_URL=mysql://root:W%%40m%%40mp3l%%40x@localhost:3306/erp
set NEXTAUTH_URL=http://localhost:3005
:loop
echo Starting ERP on port 3005...
npm run dev -- -p 3005
echo Server stopped. Restarting in 5 seconds...
timeout /t 5 /nobreak >nul
goto loop
