# Database Setup Guide

## Quick Start

### 1. Initialize Database

Run this command from the `backend` directory:

```bash
python init_db.py
```

Or on Windows, double-click:
```
setup_database.bat
```

This will:
- ✅ Create all database tables (users, locations, products, sales, activity_logs)
- ✅ Add 4 Ekiti store locations
- ✅ Create admin and worker accounts
- ✅ Add sample products

### 2. Start the Server

```bash
python main.py
```

Server will start at: `http://127.0.0.1:8000`

### 3. Test the Setup

Visit: `http://127.0.0.1:8000/docs` to see the API documentation

## Default Accounts

After running `init_db.py`, you'll have these accounts:

### Admin Account
- **Username**: `admin`
- **Password**: `admin123`
- **Access**: All locations, all features

### Worker Accounts

| Username | Password   | Location      |
|----------|------------|---------------|
| `otun`   | worker123  | Otun Ekiti    |
| `ikere`  | worker123  | Ikere Ekiti   |
| `ado`    | worker123  | Ado Ekiti     |
| `oye`    | worker123  | Oye Ekiti     |

## What Gets Created

### Tables
1. **locations** - Store locations
2. **users** - User accounts
3. **products** - Product inventory
4. **sales** - Sales records
5. **activity_logs** - Activity tracking

### Sample Data
- 4 Ekiti locations (Otun, Ikere, Ado, Oye)
- 1 admin user + 4 worker users
- 5 sample oil products across different locations

## Verify Setup

### Check Tables Were Created
```bash
# In Supabase SQL Editor, run:
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public';
```

### Check Data Was Inserted
```bash
# In Supabase SQL Editor, run:
SELECT COUNT(*) as location_count FROM locations;
SELECT COUNT(*) as user_count FROM users;
SELECT COUNT(*) as product_count FROM products;
```

Expected results:
- 4 locations
- 5 users (1 admin + 4 workers)
- 5 sample products

## Troubleshooting

### "Cannot connect to database"
- Check your `.env` file exists in `backend/` directory
- Verify DATABASE_URL is correct
- Test connection: `python -c "from database import engine; print('Connected!')"`

### "Table already exists"
If you need to reset:
1. Go to Supabase SQL Editor
2. Run: `DROP TABLE IF EXISTS activity_logs, sales, products, users, locations CASCADE;`
3. Run `python init_db.py` again

### Import errors
Make sure you're in the `backend` directory when running commands:
```bash
cd backend
python init_db.py
```

## Manual Setup (Alternative)

If the Python script doesn't work, you can manually run the SQL:

1. Open `supabase_schema.sql`
2. Copy all the SQL
3. Go to your Supabase project → SQL Editor
4. Paste and execute the SQL
5. Manually add users with hashed passwords

## Next Steps

After successful setup:

1. ✅ Start the backend: `python main.py`
2. ✅ Open frontend: `http://127.0.0.1:8000/login.html`
3. ✅ Login with admin credentials
4. ✅ Start adding products!

## Need Help?

Check these files:
- `DATABASE_CONNECTION_GUIDE.md` - Frontend API integration
- `supabase_schema.sql` - Full SQL schema
- `init_db.py` - Initialization script source
