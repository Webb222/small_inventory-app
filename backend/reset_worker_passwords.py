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

def reset_passwords():
    db = SessionLocal()
    try:
        # Get all workers
        result = db.execute(
            text("SELECT id, username, name FROM users WHERE role = 'worker'")
        )
        workers = result.fetchall()
        
        print("\n🔑 Resetting Worker Passwords")
        print("=" * 80)
        
        for worker in workers:
            user_id, username, name = worker
            # Set password to username
            password = username
            password_hash = pwd_context.hash(password)
            
            db.execute(
                text("UPDATE users SET password_hash = :hash WHERE id = :id"),
                {"hash": password_hash, "id": user_id}
            )
            
            print(f"✅ {name}")
            print(f"   Username: {username}")
            print(f"   Password: {password}")
            print("-" * 80)
        
        db.commit()
        print(f"\n✅ Reset {len(workers)} worker passwords successfully!")
        print("\n📝 Summary: All worker passwords set to match their username")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    reset_passwords()
