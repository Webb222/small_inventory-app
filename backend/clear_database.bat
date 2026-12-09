@echo off
echo ========================================
echo OilPro Inventory - Clear Database
echo ========================================
echo.
echo This will DELETE all products, sales, and activity logs
echo Users and Locations will be PRESERVED
echo.
python clear_db.py
echo.
pause
