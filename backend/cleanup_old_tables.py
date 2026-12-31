"""
Clean up old tables and data - fresh start with master products structure
"""
from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from database import SessionLocal

def cleanup_and_fresh_start():
    """Drop old products data and start fresh"""
    db = SessionLocal()
    try:
        print("\n" + "="*80)
        print("🧹 CLEANING UP OLD DATA")
        print("="*80)
        
        # Step 1: Clear new tables
        print("\n1️⃣ Clearing master_products and product_inventory...")
        db.execute(text("TRUNCATE TABLE product_inventory CASCADE"))
        db.execute(text("TRUNCATE TABLE master_products RESTART IDENTITY CASCADE"))
        db.commit()
        print("   ✅ Cleared new tables")
        
        # Step 2: Drop old products table (or just clear it)
        print("\n2️⃣ Clearing old products table...")
        db.execute(text("TRUNCATE TABLE products RESTART IDENTITY CASCADE"))
        db.commit()
        print("   ✅ Cleared old products table")
        
        # Step 3: Verify
        print("\n3️⃣ Verifying clean state...")
        
        master_count = db.execute(text("SELECT COUNT(*) FROM master_products")).fetchone()[0]
        inventory_count = db.execute(text("SELECT COUNT(*) FROM product_inventory")).fetchone()[0]
        old_products_count = db.execute(text("SELECT COUNT(*) FROM products")).fetchone()[0]
        
        print(f"   📦 Master Products: {master_count}")
        print(f"   📊 Product Inventory: {inventory_count}")
        print(f"   🗄️  Old Products Table: {old_products_count}")
        
        print("\n" + "="*80)
        print("✅ CLEANUP COMPLETE!")
        print("="*80)
        print("\n📝 Ready for fresh start!")
        print("   You can now add products manually through the admin interface.\n")
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    cleanup_and_fresh_start()
