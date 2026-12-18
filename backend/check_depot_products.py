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

def check_depot_products():
    db = SessionLocal()
    try:
        print("\n🏭 Checking Depot Products...")
        print("=" * 80)
        
        # Get depot location
        result = db.execute(
            text("SELECT id, name FROM locations WHERE is_depot = true")
        )
        depot = result.fetchone()
        
        if not depot:
            print("❌ No depot location found!")
            return
        
        depot_id, depot_name = depot
        print(f"Depot: {depot_name} (ID: {depot_id})")
        print("=" * 80)
        
        # Get products in depot
        result = db.execute(
            text("""
                SELECT 
                    p.id,
                    p.name,
                    p.price,
                    p.quantity,
                    p.category,
                    p.created_at
                FROM products p
                WHERE p.location_id = :depot_id
                ORDER BY p.name
            """),
            {"depot_id": depot_id}
        )
        
        products = result.fetchall()
        
        if not products:
            print("\n❌ No products found in depot!")
            print("\n💡 Depot should have products to fulfill retail store requests")
            return
        
        print(f"\n📦 Found {len(products)} product(s) in depot:\n")
        
        total_value = 0
        for i, product in enumerate(products, 1):
            value = product.quantity * product.price
            total_value += value
            
            print(f"{i}. {product.name}")
            print(f"   Category: {product.category}")
            print(f"   Quantity: {product.quantity} units")
            print(f"   Price: ₦{product.price:,.2f}")
            print(f"   Stock Value: ₦{value:,.2f}")
            print(f"   Added: {product.created_at.strftime('%Y-%m-%d %H:%M')}")
            print("-" * 80)
        
        print(f"\n📊 Summary:")
        print(f"   Total Products: {len(products)}")
        print(f"   Total Stock Value: ₦{total_value:,.2f}")
        
        # Check if there are any pending requests
        result = db.execute(
            text("""
                SELECT COUNT(*) as count
                FROM stock_transfers
                WHERE to_location_id = :depot_id
                AND status = 'pending'
            """),
            {"depot_id": depot_id}
        )
        
        pending = result.fetchone()
        if pending and pending.count > 0:
            print(f"   ⚠️  Pending Requests: {pending.count}")
        else:
            print(f"   ✅ No pending requests")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_depot_products()
