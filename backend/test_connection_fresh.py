"""
Fresh connection test - loads .env directly
"""
import time
import os
from dotenv import load_dotenv

# Force reload .env
load_dotenv(override=True)

print("=" * 70)
print("🔄 FRESH CONNECTION TEST")
print("=" * 70)

db_url = os.getenv("DATABASE_URL")
print(f"\n📍 Current DATABASE_URL from .env:")
print(f"   {db_url[:60]}...")

if "pooler" in db_url:
    print("\n✅ Using POOLER connection")
elif "db." in db_url:
    print("\n⚠️  Using DIRECT connection (may not work on MTN)")
else:
    print("\n❓ Unknown connection type")

# Now test
print("\n🧪 Testing connection...\n")

from sqlalchemy import create_engine, text

engine = create_engine(db_url)

times = []
for i in range(1, 4):
    try:
        start = time.time()
        conn = engine.connect()
        result = conn.execute(text('SELECT * FROM products'))
        products = result.fetchall()
        elapsed = time.time() - start
        conn.close()
        times.append(elapsed)
        
        status = "✅" if elapsed < 1 else "⚠️" if elapsed < 3 else "❌"
        print(f"  {status} Query {i}: {elapsed:.2f}s")
    except Exception as e:
        print(f"  ❌ Query {i} failed: {e}")
        break

if times:
    print("\n" + "=" * 70)
    print(f"Average: {sum(times)/len(times):.2f}s")
    print(f"Best:    {min(times):.2f}s")
    print("=" * 70)
