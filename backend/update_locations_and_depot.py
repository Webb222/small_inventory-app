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

def update_locations():
    db = SessionLocal()
    try:
        print("\n🔄 Updating Locations...")
        print("=" * 80)
        
        # Clear existing locations
        db.execute(text("DELETE FROM locations"))
        print("✅ Cleared old locations")
        
        # Insert new locations
        locations = [
            (1, 'Aramoko Seal Oil', 'Aramoko, Ekiti State', '+234 803 456 7890', 'Manager Name', False),
            (2, 'Ikere Seal Oil', 'Ikere, Ekiti State', '+234 805 123 4567', 'Manager Name', False),
            (3, 'Oye Seal Oil', 'Oye, Ekiti State', '+234 807 890 1234', 'Manager Name', False),
            (4, 'Otun Seal Oil', 'Otun, Ekiti State', '+234 809 345 6789', 'Manager Name', False),
            (5, 'Ido Shop (Depot)', 'Ido, Ekiti State', '+234 802 567 8901', 'Depot Manager', True),
        ]
        
        for loc in locations:
            db.execute(
                text("""
                    INSERT INTO locations (id, name, address, phone, manager, is_depot)
                    VALUES (:id, :name, :address, :phone, :manager, :is_depot)
                """),
                {
                    "id": loc[0],
                    "name": loc[1],
                    "address": loc[2],
                    "phone": loc[3],
                    "manager": loc[4],
                    "is_depot": loc[5]
                }
            )
            depot_label = " (DEPOT)" if loc[5] else ""
            print(f"✅ Added: {loc[1]}{depot_label}")
        
        db.commit()
        print("\n✅ All locations updated successfully!")
        print("\n📋 New Locations:")
        print("1. Aramoko Seal Oil")
        print("2. Ikere Seal Oil")
        print("3. Oye Seal Oil")
        print("4. Otun Seal Oil")
        print("5. Ido Shop (Depot) ⭐")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    update_locations()
