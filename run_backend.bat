@echo off
echo ===================================================
echo     Starting VaxVerify Flask Backend Server
echo ===================================================
cd backend
python seed_data.py
python app.py
pause

