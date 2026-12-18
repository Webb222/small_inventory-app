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

def check_admin():
    db = SessionLocal()
    try:
        result = db.execute(
            text("SELECT id, username, email, name, role, is_active FROM users WHERE role = 'admin'")
        )
        admins = result.fetchall()
        
        print("\n📋 Admin Accounts:")
        print("=" * 80)
        for admin in admins:
            print(f"ID: {admin[0]}")
            print(f"Username: {admin[1]}")
            print(f"Email: {admin[2]}")
            print(f"Name: {admin[3]}")
            print(f"Role: {admin[4]}")
            print(f"Active: {admin[5]}")
            print("-" * 80)
        
        if not admins:
            print("No admin accounts found!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_admin()
