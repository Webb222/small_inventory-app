"""
Clear ALL data from database including audit trail (keep tables structure)
"""
import sys
from database import SessionLocal
from models.product import Product
from models.sale import Sale
from models.activity_log import ActivityLog

def clear_all_data():
    """Clear products, sales, and ALL activity logs (audit trail)"""
    db = SessionLocal()
    
    print("\n" + "="*60)
    print("🗑️  CLEARING ALL DATA INCLUDING AUDIT TRAIL")
    print("="*60 + "\n")
    
    try:
        # Count before deletion
        products_count = db.query(Product).count()
        sales_count = db.query(Sale).count()
        logs_count = db.query(ActivityLog).count()
        
        print(f"Current data:")
        print(f"  Products: {products_count}")
        print(f"  Sales: {sales_count}")
        print(f"  Activity Logs (Audit Trail): {logs_count}")
        print()
        
        if products_count == 0 and sales_count == 0 and logs_count == 0:
            print("✅ Database is already empty!")
            return
        
        # Confirm deletion
        print("⚠️  This will delete:")
        print("   - All products")
        print("   - All sales records")
        print("   - ALL audit trail entries (login/logout logs)")
        print()
        confirm = input("Are you sure? Type 'YES' to confirm: ")
        if confirm != 'YES':
            print("❌ Cancelled")
            return
        
        print("\n🗑️  Deleting data...")
        
        # Delete all activity logs (audit trail)
        if logs_count > 0:
            deleted = db.query(ActivityLog).delete()
            print(f"  ✅ Deleted {deleted} audit trail entries")
        
        # Delete all sales
        if sales_count > 0:
            deleted = db.query(Sale).delete()
            print(f"  ✅ Deleted {deleted} sales")
        
        # Delete all products
        if products_count > 0:
            deleted = db.query(Product).delete()
            print(f"  ✅ Deleted {deleted} products")
        
        # Commit changes
        db.commit()
        
        print("\n" + "="*60)
        print("✅ ALL DATA CLEARED SUCCESSFULLY")
        print("="*60)
        print("\n📋 Tables still exist, only data was removed")
        print("💡 Users and Locations are preserved")
        print("🧹 Audit trail is now empty")
        print("🚀 You can now start fresh\n")
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Error clearing database: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    finally:
        db.close()

def main():
    print("\n" + "="*60)
    print("OilPro Inventory - Complete Database Cleaner")
    print("="*60)
    
    try:
        clear_all_data()
    except KeyboardInterrupt:
        print("\n\n❌ Cancelled by user")
        sys.exit(0)

if __name__ == "__main__":
    main()
