import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv
from datetime import datetime

# Load environment variables
load_dotenv()

# Database connection
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def add_depot_products():
    db = SessionLocal()
    try:
        print("\n📦 Adding Products to Depot...")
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
        
        # Sample products for depot warehouse
        # Note: Quantities are in UNITS (depot UI will show as cartons/packs)
        products = [
            {
                'name': 'Total Oil',
                'category': 'Engine Oil',
                'price': 10000.00,
                'quantity': 1200,  # 100 cartons (12 units per carton)
                'description': 'Premium engine oil for all vehicle types'
            },
            {
                'name': 'NNPC Oil',
                'category': 'Engine Oil',
                'price': 30000.00,
                'quantity': 600,  # 50 cartons
                'description': 'High-quality NNPC branded engine oil'
            },
            {
                'name': 'Supreme Oil',
                'category': 'Engine Oil',
                'price': 10000.00,
                'quantity': 1200,  # 100 cartons
                'description': 'Supreme quality motor oil'
            },
            {
                'name': 'David Oil',
                'category': 'Engine Oil',
                'price': 20000.00,
                'quantity': 840,  # 70 cartons
                'description': 'David brand premium engine oil'
            },
            {
                'name': 'Bovas Oil',
                'category': 'Lubricant',
                'price': 20000.00,
                'quantity': 480,  # 40 cartons
                'description': 'Multi-purpose lubricant oil'
            },
            {
                'name': 'Dickson Oil',
                'category': 'Engine Oil',
                'price': 40000.00,
                'quantity': 360,  # 30 cartons
                'description': 'Premium Dickson brand oil'
            },
            {
                'name': 'Eva Oil',
                'category': 'Cooking Oil',
                'price': 10000.00,
                'quantity': 600,  # 50 cartons
                'description': 'Eva cooking and frying oil'
            },
            {
                'name': 'James Oil',
                'category': 'Engine Oil',
                'price': 10000.00,
                'quantity': 480,  # 40 cartons
                'description': 'James brand motor oil'
            },
            {
                'name': 'Bimpe Oil',
                'category': 'Engine Oil',
                'price': 30000.00,
                'quantity': 360,  # 30 cartons
                'description': 'Bimpe high-performance engine oil'
            },
            {
                'name': 'David Gear Oil',
                'category': 'Gear Oil',
                'price': 10000.00,
                'quantity': 480,  # 40 cartons
                'description': 'Specialized gear oil for transmissions'
            },
            {
                'name': 'Esther Brake Oil',
                'category': 'Brake Fluid',
                'price': 20000.00,
                'quantity': 360,  # 30 cartons
                'description': 'High-quality brake fluid'
            },
            {
                'name': 'Gin Oil',
                'category': 'Engine Oil',
                'price': 50000.00,
                'quantity': 240,  # 20 cartons
                'description': 'Premium Gin brand synthetic oil'
            }
        ]
        
        print(f"\nAdding {len(products)} products to depot warehouse...\n")
        
        total_value = 0
        for i, product in enumerate(products, 1):
            # Insert product
            db.execute(
                text("""
                    INSERT INTO products 
                    (name, category, price, quantity, description, location_id, created_at, updated_at)
                    VALUES 
                    (:name, :category, :price, :quantity, :description, :location_id, :created_at, :updated_at)
                """),
                {
                    "name": product['name'],
                    "category": product['category'],
                    "price": product['price'],
                    "quantity": product['quantity'],
                    "description": product['description'],
                    "location_id": depot_id,
                    "created_at": datetime.now(),
                    "updated_at": datetime.now()
                }
            )
            
            cartons = product['quantity'] // 12
            value = product['quantity'] * product['price']
            total_value += value
            
            print(f"{i}. {product['name']}")
            print(f"   Category: {product['category']}")
            print(f"   Quantity: {product['quantity']} units ({cartons} cartons)")
            print(f"   Price: ₦{product['price']:,.2f} per unit")
            print(f"   Stock Value: ₦{value:,.2f}")
            print("-" * 80)
        
        db.commit()
        
        print(f"\n📊 Summary:")
        print(f"   Products Added: {len(products)}")
        print(f"   Total Stock Value: ₦{total_value:,.2f}")
        print(f"   Location: {depot_name}")
        
        print(f"\n✅ Depot products added successfully!")
        print(f"\n💡 Next Steps:")
        print(f"   1. Login as depot_manager to view depot stock")
        print(f"   2. Retail stores can now request stock from depot")
        print(f"   3. Depot manager approves and packages requests")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    add_depot_products()
