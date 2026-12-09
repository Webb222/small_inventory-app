"""
Clear all data from database (keep tables structure)
"""
import sys
from sqlalchemy import text
from database import SessionLocal
from models.product import Product
from models.sale import Sale
from models.activity_log import ActivityLog

def clear_database():
    """Clear all products, sales, and activity logs"""
    db = SessionLocal()
    
    print("\n" + "="*60)
    print("🗑️  CLEARING DATABASE")
    print("="*60 + "\n")
    
    try:
        # Count before deletion
        products_count = db.query(Product).count()
        sales_count = db.query(Sale).count()
        logs_count = db.query(ActivityLog).count()
        
        print(f"Current data:")
        print(f"  Products: {products_count}")
        print(f"  Sales: {sales_count}")
        print(f"  Activity Logs: {logs_count}")
        print()
        
        if products_count == 0 and sales_count == 0 and logs_count == 0:
            print("✅ Database is already empty!")
            return
        
        # Confirm deletion
        confirm = input("⚠️  Are you sure you want to delete ALL data? (yes/no): ")
        if confirm.lower() != 'yes':
            print("❌ Cancelled")
            return
        
        print("\n🗑️  Deleting data...")
        
        # Delete all products
        if products_count > 0:
            db.query(Product).delete()
            print(f"  ✅ Deleted {products_count} products")
        
        # Delete all sales
        if sales_count > 0:
            db.query(Sale).delete()
            print(f"  ✅ Deleted {sales_count} sales")
        
        # Delete all activity logs
        if logs_count > 0:
            db.query(ActivityLog).delete()
            print(f"  ✅ Deleted {logs_count} activity logs")
        
        # Commit changes
        db.commit()
        
        print("\n" + "="*60)
        print("✅ DATABASE CLEARED SUCCESSFULLY")
        print("="*60)
        print("\n📋 Tables still exist, only data was removed")
        print("💡 Users and Locations are preserved")
        print("🚀 You can now add new products from scratch\n")
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Error clearing database: {e}")
        sys.exit(1)
    finally:
        db.close()

def main():
    print("\n" + "="*60)
    print("OilPro Inventory - Database Cleaner")
    print("="*60)
    
    try:
        clear_database()
    except KeyboardInterrupt:
        print("\n\n❌ Cancelled by user")
        sys.exit(0)

if __name__ == "__main__":
    main()
