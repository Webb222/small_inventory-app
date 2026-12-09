"""
Generate a secure SECRET_KEY for production deployment
"""
import secrets
import string

def generate_secret_key(length=32):
    """Generate a cryptographically secure random key"""
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))

def generate_multiple_keys():
    """Generate multiple keys to choose from"""
    print("=" * 70)
    print("🔐 SECRET KEY GENERATOR")
    print("=" * 70)
    print("\nGenerated secure SECRET_KEY values:")
    print("Choose one and add it to Railway environment variables\n")
    
    for i in range(1, 6):
        key = generate_secret_key(32)
        print(f"{i}. {key}")
    
    print("\n" + "=" * 70)
    print("📋 HOW TO USE:")
    print("=" * 70)
    print("""
1. Copy one of the keys above
2. Go to Railway dashboard
3. Navigate to: Variables tab
4. Add new variable:
   Name: SECRET_KEY
   Value: <paste key here>
5. Redeploy if needed

⚠️  IMPORTANT:
- Never commit this key to Git
- Never share this key publicly
- Use different keys for dev and production
- Keep this key secret and secure
    """)

if __name__ == "__main__":
    generate_multiple_keys()
