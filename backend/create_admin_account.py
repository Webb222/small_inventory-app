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
if not DATABASE_URL:
    raise Exception("DATABASE_URL environment variable not set")

# Create engine and session
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_admin():
    db = SessionLocal()
    try:
        # Check if admin user already exists (by username or email)
        result = db.execute(
            text("SELECT id, username, email FROM users WHERE username = :username OR email = :email"),
            {"username": "admin", "email": "admin@gmail.com"}
        )
        existing = result.fetchone()
        
        # Hash the password
        password_hash = pwd_context.hash("admin123")
        
        if existing:
            print(f"Admin user found (ID: {existing[0]}, Username: {existing[1]}, Email: {existing[2]})")
            print("Updating admin credentials...")
            
            # Update existing admin user
            db.execute(
                text("""
                    UPDATE users 
                    SET username = :username,
                        email = :email,
                        password_hash = :password_hash,
                        name = :name,
                        role = :role,
                        is_active = :is_active
                    WHERE id = :id
                """),
                {
                    "id": existing[0],
                    "username": "admin",
                    "email": "admin@gmail.com",
                    "password_hash": password_hash,
                    "name": "System Administrator",
                    "role": "admin",
                    "is_active": True
                }
            )
            db.commit()
            print("✅ Admin account updated successfully!")
        else:
            # Insert new admin user
            db.execute(
                text("""
                    INSERT INTO users (username, email, password_hash, name, role, location_id, is_active)
                    VALUES (:username, :email, :password_hash, :name, :role, :location_id, :is_active)
                """),
                {
                    "username": "admin",
                    "email": "admin@gmail.com",
                    "password_hash": password_hash,
                    "name": "System Administrator",
                    "role": "admin",
                    "location_id": None,
                    "is_active": True
                }
            )
            db.commit()
            print("✅ Admin account created successfully!")
        
        print("\n📧 Email: admin@gmail.com")
        print("🔑 Password: admin123")
        
    except Exception as e:
        print(f"❌ Error creating admin account: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_admin()
