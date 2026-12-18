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

def assign_locations():
    db = SessionLocal()
    try:
        print("\n👥 Assigning Locations to Users")
        print("=" * 80)
        
        # Get all users without locations (excluding admin and depot)
        users = db.execute(
            text("SELECT id, username, name, role FROM users WHERE location_id IS NULL AND role = 'worker'")
        ).fetchall()
        
        if not users:
            print("✅ All workers already have locations assigned")
            return
        
        # Get available retail locations (not depot)
        locations = db.execute(
            text("SELECT id, name FROM locations WHERE is_depot = false ORDER BY id")
        ).fetchall()
        
        print(f"\n📍 Available Locations:")
        for loc in locations:
            print(f"   {loc[0]}. {loc[1]}")
        
        print(f"\n👷 Workers without locations:")
        for user in users:
            print(f"   - {user[2]} (username: {user[1]})")
        
        print("\n" + "=" * 80)
        
        # Auto-assign based on username or ask
        assignments = {
            'otun': 4,      # Otun Seal Oil
            'ikere': 2,     # Ikere Seal Oil
            'oye': 3,       # Oye Seal Oil
            'ado': None,    # Need to map
            'Isreal': 1     # Aramoko Seal Oil
        }
        
        for user in users:
            username = user[1]
            location_id = assignments.get(username)
            
            if not location_id:
                # Try to match by name
                if 'aramoko' in user[2].lower():
                    location_id = 1
                elif 'ikere' in user[2].lower():
                    location_id = 2
                elif 'oye' in user[2].lower():
                    location_id = 3
                elif 'otun' in user[2].lower():
                    location_id = 4
                else:
                    location_id = 1  # Default to first location
            
            # Get location name
            loc_name = db.execute(
                text("SELECT name FROM locations WHERE id = :id"),
                {"id": location_id}
            ).fetchone()[0]
            
            # Update user
            db.execute(
                text("UPDATE users SET location_id = :location_id WHERE id = :user_id"),
                {"location_id": location_id, "user_id": user[0]}
            )
            
            print(f"✅ {user[2]} ({username}) → {loc_name}")
        
        db.commit()
        
        print("\n" + "=" * 80)
        print("✅ All users assigned to locations!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    assign_locations()
