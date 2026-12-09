"""
Final performance test - shows current status and next steps
"""
import time
from database import engine
from sqlalchemy import text

def test_speed():
    print("=" * 70)
    print("🧪 FINAL PERFORMANCE TEST")
    print("=" * 70)
    print("\nTesting query speed (3 consecutive queries)...\n")
    
    times = []
    for i in range(1, 4):
        start = time.time()
        conn = engine.connect()
        result = conn.execute(text('SELECT * FROM products'))
        products = result.fetchall()
        elapsed = time.time() - start
        conn.close()
        times.append(elapsed)
        
        status = "✅" if elapsed < 1 else "⚠️" if elapsed < 3 else "❌"
        print(f"  {status} Query {i}: {elapsed:.2f}s")
    
    avg_time = sum(times) / len(times)
    best_time = min(times)
    
    print("\n" + "=" * 70)
    print("📊 RESULTS")
    print("=" * 70)
    print(f"  Average: {avg_time:.2f}s")
    print(f"  Best:    {best_time:.2f}s")
    print(f"  Worst:   {max(times):.2f}s")
    
    print("\n" + "=" * 70)
    print("📈 PROGRESS")
    print("=" * 70)
    print("  Original (Airtel):        65.00s ❌")
    print("  After MTN:                 8.59s ⚠️")
    print("  After RLS optimization:    3.69s ⚠️")
    print(f"  Current:                   {avg_time:.2f}s", end="")
    
    if avg_time < 1:
        print(" ✅ EXCELLENT!")
    elif avg_time < 2:
        print(" ✅ GOOD!")
    elif avg_time < 3:
        print(" ⚠️  ACCEPTABLE")
    else:
        print(" ❌ STILL SLOW")
    
    print("\n" + "=" * 70)
    print("💡 NEXT STEPS TO IMPROVE")
    print("=" * 70)
    
    if avg_time > 1:
        print("\n1. 🔥 Run keep-alive service (prevents DB sleep):")
        print("   python keep_alive_service.py")
        print("   (Keep it running in background)")
        
        print("\n2. ⚡ Switch to direct connection:")
        print("   python get_direct_connection.py")
        print("   (Follow instructions to get direct URL)")
        
        print("\n3. 🧪 Test your actual frontend:")
        print("   Start backend: uvicorn main:app --reload")
        print("   Open browser and check Products page load time")
        
        print("\n4. 📊 Frontend will be faster than these tests because:")
        print("   - Connection pooling reuses connections")
        print("   - Response caching (30 seconds)")
        print("   - Multiple queries batched")
    else:
        print("\n✅ Your database is now FAST!")
        print("   - Restart backend: uvicorn main:app --reload")
        print("   - Test frontend - should be very responsive")
        print("   - Consider running keep-alive service to maintain speed")
    
    print("\n" + "=" * 70)
    print("📁 DOCUMENTATION")
    print("=" * 70)
    print("  - README_PERFORMANCE.md  - Quick guide")
    print("  - PERFORMANCE_FIX.md     - Detailed technical guide")
    print("  - PERFORMANCE_SUMMARY.md - Full analysis and next steps")
    print()

if __name__ == "__main__":
    try:
        test_speed()
    except Exception as e:
        print(f"❌ Test failed: {e}")
        print("\nMake sure:")
        print("  1. Backend .env file has DATABASE_URL")
        print("  2. Database is accessible")
        print("  3. You're connected to internet (MTN preferred)")
