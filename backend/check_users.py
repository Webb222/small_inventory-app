"""
Check what users exist in the database
"""
from sqlalchemy import text
from database import SessionLocal

db = SessionLocal()

print("\n" + "=" * 70)
print("👥 USERS IN DATABASE")
print("=" * 70)

try:
    result = db.execute(text("""
        SELECT id, username, email, name, role, is_active, location_id
        FROM users
        ORDER BY id
    """))
    
    users = result.fetchall()
    
    if not users:
        print("\n❌ No users found in database!")
    else:
        print(f"\nFound {len(users)} user(s):\n")
        
        for user in users:
            user_id, username, email, name, role, is_active, location_id = user
            status = "✅ ACTIVE" if is_active else "❌ INACTIVE"
            
            print(f"ID: {user_id}")
            print(f"   Username: {username}")
            print(f"   Name: {name}")
            print(f"   Email: {email}")
            print(f"   Role: {role}")
            print(f"   Location ID: {location_id}")
            print(f"   Status: {status}")
            print()
        
        print("=" * 70)
        print("💡 Use these credentials to login:")
        print("=" * 70)
        
        for user in users:
            username = user[1]
            role = user[4]
            print(f"   Username: {username}")
            print(f"   Password: {username}  (usually same as username)")
            print(f"   Role: {role}")
            print()
            
except Exception as e:
    print(f"\n❌ Error: {e}")
finally:
    db.close()
