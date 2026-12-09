"""
Test if consecutive queries are faster (connection reuse)
"""
import time
from database import engine
from sqlalchemy import text

print("Testing 5 consecutive queries...")
print("This checks if connection pooling helps speed\n")

times = []

for i in range(1, 6):
    start = time.time()
    conn = engine.connect()
    result = conn.execute(text('SELECT * FROM products'))
    products = result.fetchall()
    elapsed = time.time() - start
    conn.close()
    
    times.append(elapsed)
    print(f"  Query {i}: {elapsed:.2f}s")

print("\n" + "=" * 50)
print("ANALYSIS:")
print("=" * 50)
print(f"  First query:  {times[0]:.2f}s")
print(f"  Average rest: {sum(times[1:]) / len(times[1:]):.2f}s")
print(f"  Best time:    {min(times):.2f}s")
print(f"  Worst time:   {max(times):.2f}s")

if max(times) - min(times) > 2:
    print("\n⚠️  High variance - database is waking up / connection unstable")
elif min(times) < 1:
    print("\n✅ Connection pooling works - queries CAN be fast!")
    print("   Problem is cold start / first connection")
else:
    print("\n⚠️  All queries are slow - deeper issue exists")
