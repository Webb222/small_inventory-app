# OilPro Inventory Backend

FastAPI + Supabase backend for OilPro Inventory Management System.

## Setup Instructions

### 1. Install Python Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Set up Supabase

1. Go to [https://supabase.com](https://supabase.com) and create a new project
2. Wait for the database to be created
3. Go to **SQL Editor** in Supabase dashboard
4. Copy the contents of `supabase_schema.sql` and run it
5. Go to **Settings > API** to get your:
   - Project URL
   - Anon public key
   - Service role key

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your Supabase credentials:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_role_key
SECRET_KEY=generate_with_command_below
```

Generate a secret key:
```bash
openssl rand -hex 32
```

### 4. Create Initial Admin User

After running the SQL schema, create an admin user manually in Supabase:

```sql
INSERT INTO users (username, email, password_hash, name, role) VALUES
('admin', 'admin@oilpro.com', '$2b$12$...', 'Admin User', 'admin');
```

Or use Python to hash the password:
```python
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
print(pwd_context.hash("admin123"))
```

### 5. Run the Server

```bash
python main.py
```

Or with uvicorn directly:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API**: http://localhost:8000
- **Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/register` - Register new user (admin only)
- `GET /api/v1/auth/me` - Get current user

### Products
- `GET /api/v1/products` - List products (filtered by location for workers)
- `POST /api/v1/products` - Create product
- `GET /api/v1/products/{id}` - Get product details
- `PUT /api/v1/products/{id}` - Update product
- `DELETE /api/v1/products/{id}` - Delete product

### Sales
- `GET /api/v1/sales` - List sales
- `POST /api/v1/sales` - Record sale
- `GET /api/v1/sales/{id}` - Get sale details

### Locations
- `GET /api/v1/locations` - List all locations
- `GET /api/v1/locations/{id}` - Get location details

### Activity Logs
- `GET /api/v1/activity-logs` - List activity logs
- `POST /api/v1/activity-logs` - Create activity log

## Database Schema

The database includes:
- **users** - User accounts (admin & workers)
- **locations** - 4 Ekiti locations
- **products** - Product inventory per location
- **sales** - Sales transactions
- **activity_logs** - Audit trail

## Security Features

- JWT token authentication
- Password hashing with bcrypt
- Row Level Security (RLS) in Supabase
- CORS protection
- Role-based access control (admin vs worker)

## Next Steps

1. Create route files in `routes/` directory
2. Update `main.py` to include the routes
3. Test API endpoints with the frontend
4. Deploy backend to a hosting service (Railway, Render, Fly.io, etc.)
