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

def check_all_locations():
    db = SessionLocal()
    try:
        print("\n📍 Checking Products Across All Locations...")
        print("=" * 80)
        
        # Get all locations
        result = db.execute(
            text("""
                SELECT id, name, is_depot 
                FROM locations 
                ORDER BY is_depot DESC, name
            """)
        )
        
        locations = result.fetchall()
        
        if not locations:
            print("❌ No locations found!")
            return
        
        print(f"Found {len(locations)} location(s)\n")
        
        total_products_all = 0
        
        for location in locations:
            location_type = "🏭 DEPOT" if location.is_depot else "🏪 RETAIL"
            print(f"\n{location_type}: {location.name} (ID: {location.id})")
            print("-" * 80)
            
            # Get products for this location
            result = db.execute(
                text("""
                    SELECT 
                        p.id,
                        p.name,
                        p.quantity,
                        p.price,
                        p.category,
                        p.created_at
                    FROM products p
                    WHERE p.location_id = :location_id
                    ORDER BY p.name
                """),
                {"location_id": location.id}
            )
            
            products = result.fetchall()
            
            if not products:
                print("   ❌ No products")
            else:
                total_value = 0
                for i, product in enumerate(products, 1):
                    value = product.quantity * product.price
                    total_value += value
                    print(f"   {i}. {product.name}")
                    print(f"      Quantity: {product.quantity} units | Price: ₦{product.price:,.2f} | Value: ₦{value:,.2f}")
                
                print(f"\n   📊 Subtotal: {len(products)} products | ₦{total_value:,.2f}")
                total_products_all += len(products)
        
        print("\n" + "=" * 80)
        print(f"🎯 GRAND TOTAL: {total_products_all} products across all locations")
        print("=" * 80)
        
        # Check the intended flow
        print("\n💡 INTENDED FLOW:")
        print("   1. Depot (Ido Shop) = Main warehouse with ALL products")
        print("   2. Retail Stores = Request stock from depot as needed")
        print("   3. Depot Manager = Approves and packages transfers")
        print("   4. Retail Stores = Receive stock and sell to customers")
        
        print("\n⚠️  CURRENT ISSUE:")
        depot = next((l for l in locations if l.is_depot), None)
        if depot:
            result = db.execute(
                text("SELECT COUNT(*) as count FROM products WHERE location_id = :id"),
                {"id": depot.id}
            )
            depot_count = result.fetchone().count
            if depot_count == 0:
                print("   ❌ Depot has NO products - should be the main warehouse!")
        
        print("\n✅ RECOMMENDED ACTION:")
        print("   1. Clear all products from database")
        print("   2. Add products ONLY to depot (Ido Shop)")
        print("   3. Retail stores request from depot using 'Request Stock' page")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_all_locations()
