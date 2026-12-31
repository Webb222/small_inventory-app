"""
Analyze product structure across locations
"""
from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from database import SessionLocal
from collections import defaultdict

def analyze_products():
    """Analyze how products are distributed across locations"""
    db = SessionLocal()
    try:
        # Get all products with location names
        result = db.execute(text("""
            SELECT 
                p.id,
                p.name,
                p.sku,
                p.category,
                p.price,
                p.quantity,
                p.liters,
                l.name as location_name,
                p.location_id
            FROM products p
            LEFT JOIN locations l ON p.location_id = l.id
            ORDER BY p.name, l.name
        """))
        
        products = result.fetchall()
        
        # Group by product name
        by_name = defaultdict(list)
        for p in products:
            by_name[p[1]].append(p)
        
        print("\n" + "="*100)
        print("📦 PRODUCT DISTRIBUTION ANALYSIS")
        print("="*100)
        
        for product_name, instances in by_name.items():
            print(f"\n🔸 {product_name}")
            print(f"   Found in {len(instances)} location(s):")
            print("-" * 90)
            
            for p in instances:
                pid, name, sku, category, price, qty, liters, loc_name, loc_id = p
                print(f"   ID: {pid:<4} | SKU: {sku:<15} | Location: {loc_name:<20} | Price: ₦{price:>8} | Qty: {qty:>3} | Liters: {liters or 0}L")
            
            # Check if prices are different
            prices = [p[4] for p in instances]
            if len(set(prices)) > 1:
                print(f"   ⚠️  INCONSISTENT PRICES: {set(prices)}")
        
        print("\n" + "="*100)
        print(f"\n📊 SUMMARY:")
        print(f"   Total unique product names: {len(by_name)}")
        print(f"   Total product records: {len(products)}")
        print(f"   Average locations per product: {len(products) / len(by_name):.1f}")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    analyze_products()
