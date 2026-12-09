@echo off
echo ========================================
echo OilPro Inventory - Database Setup
echo ========================================
echo.
echo This will initialize your database with:
echo - Create all tables
echo - Add 4 Ekiti locations
echo - Add admin and worker accounts
echo - Add sample products
echo.
pause
echo.
python init_db.py
echo.
pause
