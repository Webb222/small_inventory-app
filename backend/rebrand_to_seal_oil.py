"""
Complete Rebranding Script for Seal Oil Locations
- Adds is_depot column to locations
- Updates all locations to new Seal Oil branding
- Preserves user accounts but updates their locations
"""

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

def rebrand_system():
    db = SessionLocal()
    try:
        print("\n" + "=" * 80)
        print("🔄 SEAL OIL REBRANDING - STARTING")
        print("=" * 80)
        
        # Step 1: Add is_depot column
        print("\n📋 Step 1: Adding is_depot column...")
        result = db.execute(text("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='locations' AND column_name='is_depot'
        """))
        
        if not result.fetchone():
            db.execute(text("""
                ALTER TABLE locations 
                ADD COLUMN is_depot BOOLEAN NOT NULL DEFAULT FALSE
            """))
            db.commit()
            print("   ✅ Added is_depot column")
        else:
            print("   ✅ is_depot column already exists")
        
        # Step 2: Note that we'll update locations in place
        print("\n📋 Step 2: Preparing to update locations in place...")
        result = db.execute(text("SELECT COUNT(*) FROM users WHERE location_id IS NOT NULL"))
        user_count = result.fetchone()[0]
        result = db.execute(text("SELECT COUNT(*) FROM products WHERE location_id IS NOT NULL"))
        product_count = result.fetchone()[0]
        print(f"   ℹ️  {user_count} users and {product_count} products linked to locations")
        print(f"   ℹ️  Will update locations in place (no deletion needed)")

        
        # Step 3: Update existing locations in place (don't delete)
        print("\n📋 Step 3: Updating locations...")
        
        new_locations = [
            (1, 'Aramoko Seal Oil', 'Aramoko, Ekiti State', '+234 803 456 7890', 'Manager Name', False),
            (2, 'Ikere Seal Oil', 'Ikere, Ekiti State', '+234 805 123 4567', 'Manager Name', False),
            (3, 'Oye Seal Oil', 'Oye, Ekiti State', '+234 807 890 1234', 'Manager Name', False),
            (4, 'Otun Seal Oil', 'Otun, Ekiti State', '+234 809 345 6789', 'Manager Name', False),
            (5, 'Ido Shop (Depot)', 'Ido, Ekiti State', '+234 802 567 8901', 'Depot Manager', True),
        ]
        
        for loc in new_locations:
            # Check if location exists
            result = db.execute(text("SELECT id FROM locations WHERE id = :id"), {"id": loc[0]})
            exists = result.fetchone()
            
            if exists:
                # Update existing location
                db.execute(
                    text("""
                        UPDATE locations 
                        SET name = :name, address = :address, phone = :phone, 
                            manager = :manager, is_depot = :is_depot
                        WHERE id = :id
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
            else:
                # Insert new location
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
            
            depot_label = " 🏭 DEPOT" if loc[5] else " 🛢️"
            print(f"   ✅ {loc[1]}{depot_label}")
        
        db.commit()
        
        # Step 4: Summary
        print("\n" + "=" * 80)
        print("✅ REBRANDING COMPLETE!")
        print("=" * 80)
        print("\n📊 New Locations:")
        print("   1. Aramoko Seal Oil 🛢️")
        print("   2. Ikere Seal Oil 🛢️")
        print("   3. Oye Seal Oil 🛢️")
        print("   4. Otun Seal Oil 🛢️")
        print("   5. Ido Shop (Depot) 🏭 ⭐")
        print(f"\n👥 All user and product associations preserved")
        print("\n💡 Next Steps:")
        print("   - Restart backend server")
        print("   - Clear browser cache or localStorage")
        print("   - Login and verify new location names")
        print("   - Create depot accounts for Ido Shop")
        print("\n")
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    rebrand_system()
