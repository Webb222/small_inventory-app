"""
Check current database contents
"""
from database import SessionLocal
from models.product import Product
from models.sale import Sale
from models.activity_log import ActivityLog
from models.user import User
from models.location import Location

def check_database():
    """Display current database contents"""
    db = SessionLocal()
    
    print("\n" + "="*60)
    print("📊 DATABASE CONTENTS")
    print("="*60 + "\n")
    
    try:
        # Count all tables
        users_count = db.query(User).count()
        locations_count = db.query(Location).count()
        products_count = db.query(Product).count()
        sales_count = db.query(Sale).count()
        logs_count = db.query(ActivityLog).count()
        
        print(f"Users:          {users_count}")
        print(f"Locations:      {locations_count}")
        print(f"Products:       {products_count}")
        print(f"Sales:          {sales_count}")
        print(f"Activity Logs:  {logs_count}")
        print()
        
        # Show products if any
        if products_count > 0:
            print("="*60)
            print("📦 PRODUCTS:")
            print("="*60)
            products = db.query(Product).all()
            for p in products:
                # Get location name if exists
                location_name = "Unknown"
                if p.location_id:
                    location = db.query(Location).filter(Location.id == p.location_id).first()
                    if location:
                        location_name = location.name
                
                print(f"  ID: {p.id}")
                print(f"  Name: {p.name}")
                print(f"  Category: {p.category}")
                print(f"  Quantity: {p.quantity}")
                print(f"  Price: ₦{p.price}")
                print(f"  Location: {location_name} (ID: {p.location_id})")
                print()
        
        # Show locations if any
        if locations_count > 0:
            print("="*60)
            print("📍 LOCATIONS:")
            print("="*60)
            locations = db.query(Location).all()
            for loc in locations:
                print(f"  ID: {loc.id}")
                print(f"  Name: {loc.name}")
                print()
        
        # Show users if any
        if users_count > 0:
            print("="*60)
            print("👥 USERS:")
            print("="*60)
            users = db.query(User).all()
            for u in users:
                print(f"  ID: {u.id}")
                print(f"  Username: {u.username}")
                print(f"  Email: {u.email}")
                print(f"  Role: {u.role}")
                print()
        
        print("="*60)
        
    except Exception as e:
        print(f"❌ Error checking database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_database()
