# OilPro Inventory - Database Connection Guide

## Overview
The system now connects to PostgreSQL database via FastAPI backend. Products and data are stored in the database instead of just browser localStorage.

## Backend Setup

### 1. Database Connection
- **Database URL**: Already configured in `backend/.env`
- **Connection String**: `postgresql://postgres.tqklvilwcltpwzyapgxi:ahoxe9ddyeHbDbjf@aws-1-eu-west-1.pooler.supabase.com:5432/postgres`

### 2. Start the Backend Server
```bash
cd backend
python main.py
```

The server will run at: `http://127.0.0.1:8000`

### 3. API Documentation
Once the server is running, visit:
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## API Endpoints Available

### Authentication
- `POST /api/v1/auth/login` - Login and get JWT token
- `GET /api/v1/auth/me` - Get current user info

### Products
- `GET /api/v1/products` - Get all products (filtered by user role)
  - Query params: `location_id`, `category`, `low_stock`
- `GET /api/v1/products/{id}` - Get single product
- `POST /api/v1/products` - Create new product
- `PUT /api/v1/products/{id}` - Update product
- `DELETE /api/v1/products/{id}` - Delete product (admin only)
- `GET /api/v1/products/location/{location_id}/stats` - Get location statistics

## Frontend Integration

### 1. API Client (`api.js`)
The frontend now includes an API client that handles:
- Authentication with JWT tokens
- Automatic token refresh
- Error handling
- Fallback to localStorage if API is unavailable

### 2. How It Works

#### Login Flow:
1. User logs in via `/login.html`
2. Frontend calls `AuthAPI.login(username, password)`
3. Backend returns JWT token
4. Token is stored in localStorage
5. All subsequent API calls include the token

#### Products Flow:
1. When viewing products, `ProductsAPI.getAll()` is called
2. Data is fetched from PostgreSQL database
3. Data is also cached in localStorage for offline access
4. When adding/editing products, `ProductsAPI.create()` or `ProductsAPI.update()` is called
5. Changes are saved to database immediately

### 3. Gradual Migration
The system supports both modes:
- **Online Mode**: Data syncs with PostgreSQL database
- **Offline Mode**: Falls back to localStorage if backend is unavailable
- **Hybrid Mode**: Reads from API, caches locally

## Database Schema

### Tables Created:
1. **users** - User accounts and authentication
2. **locations** - Store locations (Otun, Ikere, Ado, Oye Ekiti)
3. **products** - Product inventory
4. **sales** - Sales records
5. **activity_logs** - Activity tracking

### Run SQL Schema:
To create the tables, run the SQL in `backend/supabase_schema.sql` in your Supabase SQL editor:
```sql
-- See backend/supabase_schema.sql for full schema
```

## Testing the Connection

### 1. Test Backend is Running:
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

### 2. Test Login:
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin&password=admin123"
```

### 3. Test Products API:
```bash
curl -X GET "http://127.0.0.1:8000/api/v1/products" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Usage Example

### JavaScript (Frontend):
```javascript
// Login
const loginResponse = await AuthAPI.login('admin', 'admin123');
// Token is automatically stored

// Get all products
const products = await ProductsAPI.getAll();

// Get products for specific location
const locationProducts = await ProductsAPI.getAll({ location_id: 1 });

// Create new product
const newProduct = await ProductsAPI.create({
    name: "Engine Oil 10W-40",
    sku: "OTN-ENG-001",
    category: "Engine Oil",
    price: 5000,
    quantity: 100,
    reorder_level: 20,
    location_id: 1,
    image: "https://example.com/image.jpg"
});

// Update product
const updated = await ProductsAPI.update(productId, {
    quantity: 150,
    price: 5500
});

// Delete product (admin only)
await ProductsAPI.delete(productId);
```

## Security Notes

⚠️ **IMPORTANT**: The database credentials in `.env` are publicly exposed in this conversation. 
You should:
1. Regenerate the database password in Supabase
2. Update `backend/.env` with the new password
3. Never commit `.env` to version control

## Troubleshooting

### Backend won't start:
- Check Python dependencies: `pip install -r requirements.txt`
- Verify `.env` file exists in `backend/` directory
- Check database connection string is correct

### API requests fail:
- Ensure backend server is running
- Check browser console for CORS errors
- Verify JWT token is valid (not expired)

### Products not syncing:
- Open browser DevTools Console
- Check for API error messages
- Verify user is logged in with valid token
- Check backend logs for errors

## Next Steps

1. **Run SQL Schema**: Execute `backend/supabase_schema.sql` in Supabase
2. **Start Backend**: Run `python backend/main.py`
3. **Test Login**: Go to `http://127.0.0.1:8000/login.html`
4. **Add Products**: Products will now be saved to database!

## Files Modified

- ✅ `backend/routes/products.py` - Refactored to use SQLAlchemy
- ✅ `backend/main.py` - Enabled products router
- ✅ `api.js` - New API client for frontend
- ✅ `data.js` - Updated to sync with backend
- ✅ `admin.html` - Included api.js
- ✅ `index.html` - Included api.js

## Status

- ✅ Authentication API - Connected
- ✅ Products API - Connected
- ⏳ Sales API - Pending refactoring
- ⏳ Locations API - Pending refactoring
- ⏳ Activity Logs API - Pending refactoring
