"""
Test DNS resolution for both connection types
"""
import socket
import time

hosts = [
    ("Pooler (old)", "aws-1-eu-west-1.pooler.supabase.com"),
    ("Direct (new)", "db.tqklvilwcltpwzyapgxi.supabase.co"),
]

print("=" * 70)
print("🌐 DNS RESOLUTION TEST")
print("=" * 70)

for name, host in hosts:
    print(f"\n{name}:")
    print(f"  Host: {host}")
    
    try:
        start = time.time()
        ip = socket.gethostbyname(host)
        elapsed = time.time() - start
        print(f"  ✅ Resolved to: {ip}")
        print(f"  ⏱️  Time: {elapsed:.2f}s")
        
        # Test TCP connection
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(5)
            start = time.time()
            sock.connect((ip, 5432))
            elapsed = time.time() - start
            sock.close()
            print(f"  ✅ TCP Connection: {elapsed:.2f}s")
        except Exception as e:
            print(f"  ❌ TCP Connection failed: {e}")
            
    except socket.gaierror as e:
        print(f"  ❌ DNS Failed: {e}")
        print(f"     Your network cannot resolve this hostname")

print("\n" + "=" * 70)
print("💡 RECOMMENDATION")
print("=" * 70)

print("""
If direct connection DNS fails:
1. Use the pooler connection (it's working)
2. The pooler is slower but functional
3. Focus on keep-alive service instead
4. Check if you copied the full hostname correctly from Supabase
""")
