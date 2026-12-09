# 🛢️ OilPro Inventory Management System

A comprehensive petroleum products inventory management system with multi-location support, role-based access control, and real-time analytics.

## 🌟 Features

- 📦 **Product Management**: Track petroleum products across multiple locations
- 💰 **Sales Recording**: Record and track sales with stock updates
- 👥 **Multi-User Support**: Admin and worker roles with location-based permissions
- 📊 **Analytics Dashboard**: Real-time insights into inventory and sales
- 📍 **Multi-Location**: Manage 4 Ekiti State locations
- 🔐 **Secure Authentication**: JWT-based authentication with role-based access
- 📱 **Responsive Design**: Works on desktop, tablet, and mobile

## 🏢 Locations

1. **Otun Ekiti Store** - Main location
2. **Ikere Ekiti Branch** 
3. **Ado Ekiti Outlet**
4. **Oye Ekiti Office**

## 🚀 Quick Start

### Local Development

1. **Install dependencies:**
```bash
cd backend
pip install -r requirements.txt
```

2. **Set up environment variables:**
```bash
cp backend/.env.example backend/.env
# Edit .env with your database credentials
```

3. **Run the application:**
```bash
# Start keep-alive service (Terminal 1)
cd backend
python keep_alive_service.py

# Start backend server (Terminal 2)
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

4. **Access the application:**
```
http://localhost:8000/login.html
```

### Railway Deployment

See [RAILWAY_DEPLOYMENT.md](RAILWAY_DEPLOYMENT.md) for detailed deployment instructions.

**Quick deploy:**
1. Push to GitHub
2. Connect to Railway
3. Add environment variables
4. Deploy automatically

## 🔑 Demo Accounts

| Username | Password | Role | Location |
|----------|----------|------|----------|
| admin | admin123 | Admin | All locations |
| otun | worker123 | Worker | Otun Ekiti |
| ikere | worker123 | Worker | Ikere Ekiti |
| ado | worker123 | Worker | Ado Ekiti |
| oye | worker123 | Worker | Oye Ekiti |

## 🛠️ Tech Stack

**Backend:**
- FastAPI (Python)
- PostgreSQL (Supabase)
- SQLAlchemy ORM
- JWT Authentication
- Pydantic validation

**Frontend:**
- Vanilla JavaScript
- HTML5/CSS3
- Responsive design
- RESTful API integration

## 📁 Project Structure

```
Inventory_system/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── config.py            # Configuration
│   ├── database.py          # Database connection
│   ├── routes/              # API endpoints
│   ├── models/              # SQLAlchemy models
│   ├── schemas/             # Pydantic schemas
│   └── requirements.txt     # Python dependencies
├── *.html                   # Frontend pages
├── *.css                    # Stylesheets
├── *.js                     # JavaScript files
├── Procfile                 # Railway deployment
├── railway.json             # Railway config
└── README.md               # This file
```

## 🔐 Security Features

- ✅ JWT-based authentication
- ✅ Password hashing (bcrypt)
- ✅ Role-based access control
- ✅ Row-level security (optimized)
- ✅ CORS configuration
- ✅ SQL injection prevention (ORM)
- ✅ Input validation (Pydantic)

## 📊 API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/me` - Get current user

### Products
- `GET /api/v1/products` - List products
- `POST /api/v1/products` - Create product
- `PUT /api/v1/products/{id}` - Update product
- `DELETE /api/v1/products/{id}` - Delete product (admin only)

### Sales
- `GET /api/v1/sales` - List sales
- `POST /api/v1/sales` - Create sale

### Activity Logs
- `GET /api/v1/activity-logs` - List activity logs
- `POST /api/v1/activity-logs` - Create log entry

## 🧪 Testing

**Health check:**
```
http://localhost:8000/health
```

**API documentation:**
```
http://localhost:8000/docs
```

## 📈 Performance

- Optimized database queries
- Connection pooling
- RLS policy optimization
- Keep-alive service for database
- Response caching (30 seconds)

**Expected performance:**
- First query: 1-2s
- Subsequent: <1s
- Cached: <0.1s

## 🌐 Network Access

For multi-device access, see [NETWORK_ACCESS_GUIDE.md](NETWORK_ACCESS_GUIDE.md)

## 📝 Environment Variables

Required for deployment:

```bash
DATABASE_URL=postgresql://...           # Supabase connection
SECRET_KEY=your-secret-key              # JWT secret (generate securely)
ALGORITHM=HS256                         # JWT algorithm
ACCESS_TOKEN_EXPIRE_MINUTES=30          # Token expiry
API_V1_STR=/api/v1                     # API prefix
PROJECT_NAME=OilPro Inventory API       # App name
ALLOWED_ORIGINS=*                       # CORS origins
ENVIRONMENT=production                  # Environment
```

## 🚀 Deployment

### Railway (Recommended)
See [RAILWAY_DEPLOYMENT.md](RAILWAY_DEPLOYMENT.md)

### Manual Deployment
1. Set up PostgreSQL database
2. Configure environment variables
3. Install dependencies
4. Run with: `uvicorn main:app --host 0.0.0.0 --port $PORT`

## 📚 Documentation

- [Quick Start Guide](README_QUICK_START.md)
- [Railway Deployment](RAILWAY_DEPLOYMENT.md)
- [Network Access Setup](NETWORK_ACCESS_GUIDE.md)
- [Performance Optimization](PERFORMANCE_SUMMARY.md)

## 🆘 Support

**Common issues:**
- Database connection: Check DATABASE_URL and Supabase status
- Slow queries: Run keep-alive service
- Login issues: Verify users exist in database
- CORS errors: Update ALLOWED_ORIGINS

**Check logs:**
- Backend: Terminal output or Railway logs
- Frontend: Browser console (F12)

## 📄 License

MIT License - feel free to use for your projects

## 👨‍💻 Author

Built with ❤️ for petroleum inventory management

---

## 🎯 Development Roadmap

- [ ] Export reports (PDF/Excel)
- [ ] Email notifications
- [ ] Stock transfer between locations
- [ ] Advanced analytics
- [ ] Mobile app (React Native)
- [ ] Barcode scanning
- [ ] Multi-currency support

---

**Version:** 1.0.0  
**Last Updated:** 2024

🛢️ **OilPro Inventory** - Manage your petroleum products efficiently
