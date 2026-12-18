import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Database connection
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def clear_all_data():
    db = SessionLocal()
    try:
        print("\n🗑️  Clearing All Data for Fresh Start...")
        print("=" * 80)
        
        # Count current records
        sales_count = db.execute(text("SELECT COUNT(*) FROM sales")).fetchone()[0]
        transfers_count = db.execute(text("SELECT COUNT(*) FROM stock_transfers")).fetchone()[0]
        products_count = db.execute(text("SELECT COUNT(*) FROM products")).fetchone()[0]
        
        print(f"\n📊 Current Data:")
        print(f"   - Sales: {sales_count}")
        print(f"   - Transfers: {transfers_count}")
        print(f"   - Products: {products_count}")
        
        if sales_count == 0 and transfers_count == 0 and products_count == 0:
            print("\n✅ Database is already clean!")
            return
        
        print("\n🗑️  Deleting data...")
        
        # Delete in correct order (respect foreign keys)
        
        # 1. Delete sales (references products)
        if sales_count > 0:
            db.execute(text("DELETE FROM sales"))
            print(f"   ✅ Deleted {sales_count} sales records")
        
        # 2. Delete stock transfers (references products)
        if transfers_count > 0:
            db.execute(text("DELETE FROM stock_transfers"))
            print(f"   ✅ Deleted {transfers_count} transfer records")
        
        # 3. Delete products
        if products_count > 0:
            db.execute(text("DELETE FROM products"))
            print(f"   ✅ Deleted {products_count} products")
        
        db.commit()
        
        # Verify deletion
        print("\n📊 Final Count:")
        print(f"   - Sales: {db.execute(text('SELECT COUNT(*) FROM sales')).fetchone()[0]}")
        print(f"   - Transfers: {db.execute(text('SELECT COUNT(*) FROM stock_transfers')).fetchone()[0]}")
        print(f"   - Products: {db.execute(text('SELECT COUNT(*) FROM products')).fetchone()[0]}")
        
        print("\n" + "=" * 80)
        print("✅ Database cleared successfully!")
        print("\n💡 Next Steps:")
        print("   1. Login as depot_manager")
        print("   2. Add products to depot (in cartons)")
        print("   3. Retail locations can request stock")
        print("   4. Test the complete flow!")
        
        print("\n🏭 Depot Location: Ido Shop (ID: 5)")
        print("🏪 Retail Locations:")
        
        # List retail locations
        result = db.execute(text("""
            SELECT id, name 
            FROM locations 
            WHERE is_depot = false 
            ORDER BY name
        """))
        
        for location in result:
            print(f"   - {location.name} (ID: {location.id})")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    print("\n⚠️  WARNING: This will delete ALL products, sales, and transfers!")
    print("User accounts and locations will be preserved.")
    
    confirm = input("\nAre you sure you want to continue? (yes/no): ")
    
    if confirm.lower() == 'yes':
        clear_all_data()
    else:
        print("\n❌ Operation cancelled")
