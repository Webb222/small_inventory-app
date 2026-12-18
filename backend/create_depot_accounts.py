import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from passlib.context import CryptContext
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Database connection
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_depot_accounts():
    db = SessionLocal()
    try:
        # Get depot location
        result = db.execute(
            text("SELECT id, name FROM locations WHERE is_depot = true")
        )
        depot = result.fetchone()
        
        if not depot:
            print("❌ No depot location found!")
            return
        
        depot_id, depot_name = depot
        print(f"\n🏭 Creating Depot Account for: {depot_name}")
        print("=" * 80)
        
        # Create only depot manager account (worker role, managed by admin)
        account = {
            'username': 'depot_manager',
            'password': 'depot_manager',
            'name': 'Depot Manager',
            'email': 'depot.manager@solardheritage.com',
            'role': 'worker'  # Depot manager is a worker, subject to admin
        }
        
        for account in [account]:
            # Check if user exists
            existing = db.execute(
                text("SELECT id FROM users WHERE username = :username"),
                {"username": account['username']}
            ).fetchone()
            
            if existing:
                print(f"⚠️  {account['name']} already exists (username: {account['username']})")
                continue
            
            password_hash = pwd_context.hash(account['password'])
            
            db.execute(
                text("""
                    INSERT INTO users (username, password_hash, name, email, role, location_id, is_active)
                    VALUES (:username, :password_hash, :name, :email, :role, :location_id, :is_active)
                """),
                {
                    "username": account['username'],
                    "password_hash": password_hash,
                    "name": account['name'],
                    "email": account['email'],
                    "role": account['role'],
                    "location_id": depot_id,
                    "is_active": True
                }
            )
            
            print(f"✅ {account['name']}")
            print(f"   Username: {account['username']}")
            print(f"   Password: {account['password']}")
            print(f"   Role: {account['role']}")
            print("-" * 80)
        
        db.commit()
        print(f"\n✅ Depot manager account created successfully!")
        print(f"\n📝 Password matches username for easy access")
        print(f"💡 Depot manager is a worker account, managed by admin")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_depot_accounts()
