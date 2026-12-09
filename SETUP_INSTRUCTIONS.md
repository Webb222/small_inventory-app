# 🚀 OilPro Inventory - Complete Setup Instructions

## Overview
Your OilPro Inventory system is now ready to connect to PostgreSQL/Supabase database!

## 📋 Prerequisites
- Python 3.8+ installed
- PostgreSQL database (Supabase) URL ready
- Backend dependencies installed

## 🔧 Step-by-Step Setup

### Step 1: Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### Step 2: Verify Environment Variables
Check that `backend/.env` exists with:
```
DATABASE_URL=postgresql://postgres.tqklvilwcltpwzyapgxi:ahoxe9ddyeHbDbjf@aws-1-eu-west-1.pooler.supabase.com:5432/postgres
```

### Step 3: Initialize Database
```bash
cd backend
python init_db.py
```

This will:
- ✅ Create all database tables
- ✅ Add 4 Ekiti store locations
- ✅ Create admin and worker accounts
- ✅ Add 5 sample products

**Expected Output:**
```
==========================================================
OilPro Inventory - Database Initialization
==========================================================

✅ Database connection successful!
Creating database tables...
✅ Tables created successfully!
Seeding locations...
✅ Inserted 4 locations
Seeding users...
✅ Inserted 1 admin and 4 workers

Default Accounts:
==================================================
Admin:
  Username: admin | Password: admin123

Workers:
  Username: otun   | Password: worker123 (Otun Ekiti)
  Username: ikere  | Password: worker123 (Ikere Ekiti)
  Username: ado    | Password: worker123 (Ado Ekiti)
  Username: oye    | Password: worker123 (Oye Ekiti)
==================================================

Seeding sample products...
✅ Inserted 5 sample products

==========================================================
✅ Database initialization completed successfully!
==========================================================

🚀 You can now start the server with: python main.py
```

### Step 4: Start the Backend Server
```bash
python main.py
```

**Server will start at:**
- Main: `http://127.0.0.1:8000`
- API Docs: `http://127.0.0.1:8000/docs`
- Alternative Docs: `http://127.0.0.1:8000/redoc`

### Step 5: Access the Application
Open your browser and go to:
```
http://127.0.0.1:8000/login.html
```

**Login with:**
- Username: `admin`
- Password: `admin123`

## 📊 What's Available

### Default Locations
1. **Otun Ekiti Store** - Manager: John Adebayo
2. **Ikere Ekiti Branch** - Manager: Sarah Ibrahim
3. **Ado Ekiti Outlet** - Manager: Michael Okonkwo
4. **Oye Ekiti Office** - Manager: Fatima Usman

### Default Users
| Username | Password   | Role   | Location        |
|----------|------------|--------|-----------------|
| admin    | admin123   | Admin  | All Locations   |
| otun     | worker123  | Worker | Otun Ekiti      |
| ikere    | worker123  | Worker | Ikere Ekiti     |
| ado      | worker123  | Worker | Ado Ekiti       |
| oye      | worker123  | Worker | Oye Ekiti       |

### Sample Products
- Castrol Engine Oil 10W-40 (Otun Ekiti)
- Mobil 1 Synthetic Oil (Otun Ekiti)
- Total Hydraulic Oil HV 46 (Ikere Ekiti)
- Shell Gear Oil 90 (Ado Ekiti)
- BP Brake Fluid DOT 4 (Oye Ekiti)

## 🧪 Testing the Setup

### 1. Test Health Endpoint
```bash
curl http://127.0.0.1:8000/health
```

Expected response:
```json
{
  "status": "healthy",
  "database": "postgresql"
}
```

### 2. Test Login API
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin&password=admin123"
```

Should return a JWT token.

### 3. Test Products API
1. Login via web interface
2. Go to Products page
3. Products should load from database
4. Add a new product - it will save to database!

## 🔄 How Data Flows

### Before (Browser Only):
```
User Action → localStorage → Browser
```

### After (Database Connected):
```
User Action → API (FastAPI) → PostgreSQL → Response
              ↓
         localStorage (cache)
```

## 📁 File Structure

```
backend/
├── init_db.py          # Database initialization script
├── setup_database.bat  # Windows shortcut
├── DATABASE_SETUP.md   # Detailed setup guide
├── main.py            # FastAPI server
├── database.py        # SQLAlchemy connection
├── auth.py            # Authentication logic
├── config.py          # Configuration
├── .env               # Environment variables
├── models/            # Database models
│   ├── user.py
│   ├── product.py
│   ├── location.py
│   ├── sale.py
│   └── activity_log.py
├── routes/            # API endpoints
│   ├── auth.py        # ✅ Connected
│   ├── products.py    # ✅ Connected
│   ├── sales.py       # ⏳ Pending
│   ├── locations.py   # ⏳ Pending
│   └── activity_logs.py # ⏳ Pending
└── schemas/           # Pydantic schemas

frontend/
├── api.js             # API client
├── data.js            # Data management (updated)
├── auth.js            # Authentication
├── login.html         # Login page
├── admin.html         # Admin dashboard
├── worker.html        # Worker dashboard
└── ...
```

## 🎯 What's Connected

### ✅ Working Now:
- Authentication (login, JWT tokens)
- Products CRUD (create, read, update, delete)
- Location-based filtering
- Activity logging for products
- Automatic data sync

### ⏳ Coming Soon:
- Sales management API
- Locations management API
- Activity logs viewing API
- Real-time notifications

## 🐛 Troubleshooting

### Database Won't Initialize
```bash
# Test connection
python -c "from backend.database import engine; engine.connect(); print('OK')"

# Check environment
python -c "from backend.config import settings; print(settings.DATABASE_URL)"
```

### Server Won't Start
```bash
# Check if port 8000 is in use
netstat -ano | findstr :8000

# Try different port
# Edit main.py, line: uvicorn.run(..., port=8001)
```

### Frontend Can't Connect
1. Make sure backend is running
2. Check browser console for errors
3. Verify CORS settings in `main.py`
4. Check that you're using `http://127.0.0.1:8000` not `localhost`

### Products Not Saving
1. Check if you're logged in
2. Open browser DevTools → Network tab
3. Check API request/response
4. Verify JWT token in localStorage

## 📚 Additional Documentation

- **backend/DATABASE_SETUP.md** - Database initialization details
- **DATABASE_CONNECTION_GUIDE.md** - API integration guide  
- **backend/supabase_schema.sql** - Full SQL schema

## 🎉 Success Checklist

- [ ] Dependencies installed
- [ ] `.env` file exists
- [ ] Database initialized (`python init_db.py`)
- [ ] Server starts without errors
- [ ] Can access `http://127.0.0.1:8000/docs`
- [ ] Can login with admin credentials
- [ ] Products load from database
- [ ] Can add new products
- [ ] Products persist after refresh

## 🚨 Security Note

⚠️ **IMPORTANT**: The database password in this setup is exposed. For production:
1. Go to Supabase Dashboard
2. Settings → Database → Reset Password
3. Update `backend/.env` with new password
4. Never commit `.env` to version control

## 🤝 Need Help?

If something isn't working:
1. Check the error message carefully
2. Review the relevant `.md` documentation
3. Check backend logs for details
4. Verify all steps were completed

## 🎊 You're All Set!

Your OilPro Inventory system is now connected to the database and ready to use!

**Start using it:**
1. Run `python backend/main.py`
2. Open `http://127.0.0.1:8000/login.html`
3. Login and start managing your inventory!
