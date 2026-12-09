"""
Keep-Alive Service for Supabase Free Tier
Prevents database from sleeping by sending periodic queries
Run this in background: python keep_alive_service.py
"""
import time
import schedule
from datetime import datetime
from sqlalchemy import text
from database import engine

def ping_database():
    """Send a lightweight query to keep database awake"""
    try:
        conn = engine.connect()
        result = conn.execute(text("SELECT 1 as ping"))
        result.fetchone()
        conn.close()
        
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        print(f"✅ [{timestamp}] Database ping successful")
        return True
    except Exception as e:
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        print(f"❌ [{timestamp}] Database ping failed: {e}")
        return False

def run_service():
    """Run keep-alive service"""
    print("=" * 60)
    print("🔥 KEEP-ALIVE SERVICE STARTED")
    print("=" * 60)
    print("⏰ Pinging database every 5 minutes")
    print("💡 This prevents Supabase free tier from sleeping")
    print("🛑 Press Ctrl+C to stop")
    print("=" * 60)
    print()
    
    # Ping immediately on startup
    ping_database()
    
    # Schedule pings every 5 minutes
    schedule.every(5).minutes.do(ping_database)
    
    # Run scheduler
    while True:
        try:
            schedule.run_pending()
            time.sleep(30)  # Check every 30 seconds
        except KeyboardInterrupt:
            print("\n\n🛑 Keep-alive service stopped")
            break
        except Exception as e:
            print(f"⚠️  Service error: {e}")
            time.sleep(60)

if __name__ == "__main__":
    try:
        run_service()
    except Exception as e:
        print(f"❌ Service failed to start: {e}")
