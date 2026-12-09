"""
Initialize database tables and seed initial data
"""
import sys
from sqlalchemy import text
from database import engine, SessionLocal, Base
from models.user import User
from models.location import Location
from models.product import Product
from auth import get_password_hash

def create_tables():
    """Create all database tables"""
    print("Creating database tables...")
    
    # Import all models to register them
    import models
    
    Base.metadata.create_all(bind=engine)
    
    print("✅ Tables created successfully!")

def seed_locations():
    """Insert default locations"""
    db = SessionLocal()
    
    try:
        # Check if locations already exist
        existing = db.query(Location).count()
        if existing > 0:
            print(f"⚠️  Locations already exist ({existing} found). Skipping...")
            return
        
        print("Seeding locations...")
        locations = [
            Location(
                id=1,
                name="Otun Ekiti Store",
                address="Otun Ekiti, Ekiti State",
                phone="+234 803 456 7890",
                manager="John Adebayo"
            ),
            Location(
                id=2,
                name="Ikere Ekiti Branch",
                address="Ikere Ekiti, Ekiti State",
                phone="+234 805 123 4567",
                manager="Sarah Ibrahim"
            ),
            Location(
                id=3,
                name="Ado Ekiti Outlet",
                address="Ado Ekiti, Ekiti State",
                phone="+234 807 890 1234",
                manager="Michael Okonkwo"
            ),
            Location(
                id=4,
                name="Oye Ekiti Office",
                address="Oye Ekiti, Ekiti State",
                phone="+234 809 345 6789",
                manager="Fatima Usman"
            )
        ]
        
        db.add_all(locations)
        db.commit()
        print(f"✅ Inserted {len(locations)} locations")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error seeding locations: {e}")
        raise
    finally:
        db.close()

def seed_users():
    """Insert default users"""
    db = SessionLocal()
    
    try:
        # Check if users already exist
        existing = db.query(User).count()
        if existing > 0:
            print(f"⚠️  Users already exist ({existing} found). Skipping...")
            return
        
        print("Seeding users...")
        
        # Admin user
        admin = User(
            username="admin",
            email="admin@oilpro.com",
            password_hash=get_password_hash("admin123"),
            name="Admin User",
            role="admin",
            location_id=None  # Admins can access all locations
        )
        
        # Worker users for each location
        workers = [
            User(
                username="otun",
                email="otun@oilpro.com",
                password_hash=get_password_hash("worker123"),
                name="John Adebayo",
                role="worker",
                location_id=1
            ),
            User(
                username="ikere",
                email="ikere@oilpro.com",
                password_hash=get_password_hash("worker123"),
                name="Sarah Ibrahim",
                role="worker",
                location_id=2
            ),
            User(
                username="ado",
                email="ado@oilpro.com",
                password_hash=get_password_hash("worker123"),
                name="Michael Okonkwo",
                role="worker",
                location_id=3
            ),
            User(
                username="oye",
                email="oye@oilpro.com",
                password_hash=get_password_hash("worker123"),
                name="Fatima Usman",
                role="worker",
                location_id=4
            )
        ]
        
        db.add(admin)
        db.add_all(workers)
        db.commit()
        
        print(f"✅ Inserted 1 admin and {len(workers)} workers")
        print("\nDefault Accounts:")
        print("=" * 50)
        print("Admin:")
        print("  Username: admin | Password: admin123")
        print("\nWorkers:")
        print("  Username: otun   | Password: worker123 (Otun Ekiti)")
        print("  Username: ikere  | Password: worker123 (Ikere Ekiti)")
        print("  Username: ado    | Password: worker123 (Ado Ekiti)")
        print("  Username: oye    | Password: worker123 (Oye Ekiti)")
        print("=" * 50)
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error seeding users: {e}")
        raise
    finally:
        db.close()

def seed_sample_products():
    """Insert sample products"""
    db = SessionLocal()
    
    try:
        # Check if products already exist
        existing = db.query(Product).count()
        if existing > 0:
            print(f"⚠️  Products already exist ({existing} found). Skipping...")
            return
        
        print("Seeding sample products...")
        
        sample_products = [
            Product(
                name="Castrol Engine Oil 10W-40",
                sku="OTN-ENG-001",
                category="Engine Oil",
                price=5000.00,
                quantity=50,
                reorder_level=10,
                location_id=1,
                added_by="System",
                image="https://via.placeholder.com/400x300?text=Castrol+10W-40"
            ),
            Product(
                name="Mobil 1 Synthetic Oil",
                sku="OTN-ENG-002",
                category="Engine Oil",
                price=8500.00,
                quantity=30,
                reorder_level=5,
                location_id=1,
                added_by="System",
                image="https://via.placeholder.com/400x300?text=Mobil+1"
            ),
            Product(
                name="Total Hydraulic Oil HV 46",
                sku="IKR-HYD-001",
                category="Hydraulic Oil",
                price=12000.00,
                quantity=25,
                reorder_level=5,
                location_id=2,
                added_by="System",
                image="https://via.placeholder.com/400x300?text=Total+HV+46"
            ),
            Product(
                name="Shell Gear Oil 90",
                sku="ADO-GEA-001",
                category="Gear Oil",
                price=6500.00,
                quantity=40,
                reorder_level=8,
                location_id=3,
                added_by="System",
                image="https://via.placeholder.com/400x300?text=Shell+Gear+90"
            ),
            Product(
                name="BP Brake Fluid DOT 4",
                sku="OYE-BRA-001",
                category="Brake Fluid",
                price=3500.00,
                quantity=60,
                reorder_level=15,
                location_id=4,
                added_by="System",
                image="https://via.placeholder.com/400x300?text=BP+DOT+4"
            )
        ]
        
        db.add_all(sample_products)
        db.commit()
        
        print(f"✅ Inserted {len(sample_products)} sample products")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error seeding products: {e}")
        raise
    finally:
        db.close()

def test_connection():
    """Test database connection"""
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        print("✅ Database connection successful!")
        return True
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        return False

def main():
    """Main initialization function"""
    print("\n" + "="*60)
    print("OilPro Inventory - Database Initialization")
    print("="*60 + "\n")
    
    # Test connection
    if not test_connection():
        print("\n❌ Cannot connect to database. Check your .env file!")
        sys.exit(1)
    
    try:
        # Create tables
        create_tables()
        
        # Seed data
        seed_locations()
        seed_users()
        seed_sample_products()
        
        print("\n" + "="*60)
        print("✅ Database initialization completed successfully!")
        print("="*60)
        print("\n🚀 You can now start the server with: python main.py")
        print("📚 API docs will be available at: http://127.0.0.1:8000/docs\n")
        
    except Exception as e:
        print(f"\n❌ Initialization failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
