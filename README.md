# Inventory Pro - Multi-User Warehouse Management System

A comprehensive, mobile-responsive inventory management system with role-based access control, multi-warehouse support, and complete stock management features. Built with vanilla HTML, CSS, and JavaScript - no backend or database required!

## 🚀 Features

### **Authentication & User Management**
- Secure login system with role-based access
- Two user roles: Admin and Worker
- Session management with localStorage
- Activity logging for all users

### **Admin Dashboard**
- Full product management (CRUD operations)
- View all warehouse inventory
- Manage suppliers
- Access to all system features
- Comprehensive analytics dashboard
- User activity monitoring

### **Worker Dashboard**
- Warehouse-specific product view
- Stock level updates
- Stock transfers between warehouses
- Sales recording and invoice generation
- Supplier information access
- Real-time activity tracking

### **Core Features**

#### 📦 Product Management
- Add, edit, and delete products
- Product images support
- SKU tracking
- Category organization
- Minimum stock level alerts
- Price management in Nigerian Naira (₦)

#### 📊 Stock Tracking
- Real-time stock level monitoring
- Low stock alerts
- Stock status indicators (Low/Medium/High)
- Adjust stock levels (Add/Remove/Set)
- Reason tracking for all stock changes

#### 🏭 Multi-Warehouse Support
- 4 warehouse locations:
  - Lagos Main Warehouse
  - Abuja Branch
  - Port Harcourt
  - Kano Storage
- Warehouse-specific inventory
- Worker assignment to warehouses

#### 🔄 Stock Transfers
- Transfer products between warehouses
- Transfer request tracking
- Transfer history with status
- Automatic stock adjustment
- Reason documentation

#### 🚚 Supplier Management
- Supplier contact information
- Category-based suppliers
- Contact details (Email, Phone, Address)
- Supplier association with products

#### 💰 Sales & Invoicing
- Record sales transactions
- Automatic invoice generation
- Customer information capture
- Sales history tracking
- Real-time stock deduction
- Today's sales statistics

#### 📈 Analytics & Reports
- Dashboard statistics:
  - Total products
  - Total stock value
  - Low stock alerts
  - Sales count
- Warehouse-specific metrics
- Activity logs and history

## 🎨 Design Features

- Modern, clean UI with green theme
- Fully responsive (Desktop, Tablet, Mobile)
- Icon-based navigation with Font Awesome
- Beautiful stat cards with gradients
- Grid and list view options
- Smooth animations and transitions
- Toast notifications for user feedback

## 🔐 Demo Accounts

### Admin Access
- **Username:** `admin`
- **Password:** `admin123`
- **Access:** Full system access

### Worker Access
- **Username:** `worker`
- **Password:** `worker123`
- **Warehouse:** Lagos Main Warehouse
- **Access:** Limited to warehouse operations

## 🛠️ Technologies

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Icons:** Font Awesome 6.4.0
- **Fonts:** Inter (Google Fonts)
- **Storage:** LocalStorage (client-side persistence)
- **No backend required** - runs entirely in the browser!

## 📁 Project Structure

```
inventory-system/
├── index.html          # Entry point (redirects to login)
├── login.html          # Authentication page
├── admin.html          # Admin dashboard
├── worker.html         # Worker dashboard
├── styles.css          # Global styles
├── auth.js             # Authentication logic
├── data.js             # Data management & initialization
├── app.js              # Admin dashboard logic
├── worker.js           # Worker dashboard logic
└── README.md           # Documentation
```

## 🚀 Getting Started

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/Webb222/small_inventory-app.git
   cd small_inventory-app
   ```

2. **Open in browser**
   - Simply open `index.html` in any modern web browser
   - Or use a local server:
     ```bash
     # Using Python 3
     python -m http.server 8000
     
     # Using Node.js
     npx serve
     ```

3. **Login**
   - Use demo accounts above or click quick login buttons
   - Explore admin or worker dashboards

### First Time Setup

The system automatically initializes with:
- 4 warehouses
- 3 suppliers
- 10 sample products distributed across warehouses
- Empty transaction histories

All data is stored in browser's localStorage and persists across sessions.

## 💡 Usage Guide

### Admin Workflow

1. **Dashboard Overview**
   - View system-wide statistics
   - Monitor low stock alerts
   - Check total inventory value

2. **Product Management**
   - Click "Add Product" to create new items
   - Edit existing products by clicking "Edit" on product cards
   - Delete products (with confirmation)
   - Filter and sort products

3. **View Switching**
   - Toggle between Grid and List views
   - Use filters for categories and stock levels
   - Search across all products

### Worker Workflow

1. **Stock Tracking**
   - Navigate to "Stock Tracking"
   - Select product to update
   - Choose action (Add/Remove/Set stock)
   - Provide reason for change
   - Submit update

2. **Stock Transfers**
   - Go to "Stock Transfers"
   - Select product from your warehouse
   - Choose destination warehouse
   - Enter quantity and reason
   - Create transfer request

3. **Recording Sales**
   - Open "Sales & Invoices"
   - Select product to sell
   - Enter quantity and customer details
   - Complete sale (auto-generates invoice)
   - View sales history

4. **Supplier Information**
   - Access "Suppliers" section
   - View contact information
   - Check supplier categories

## 🔄 Data Persistence

All data is stored in browser's localStorage:
- `currentUser` - Active session
- `inventory` - Product data
- `warehouses` - Warehouse information
- `suppliers` - Supplier records
- `transfers` - Transfer history
- `sales` - Sales transactions
- `activityLogs` - User activity logs

**Note:** Clearing browser data will reset the system to initial state.

## 📱 Mobile Responsive

The system is fully optimized for:
- **Desktop:** Full sidebar navigation, grid layouts
- **Tablet:** Collapsible sidebar, optimized spacing
- **Mobile:** Hamburger menu, stacked layouts, touch-friendly buttons

Breakpoints:
- 1024px (Tablet landscape)
- 768px (Tablet portrait)
- 480px (Mobile)

## 🎯 Future Enhancements

Potential features for future versions:
- [ ] Export reports to PDF/Excel
- [ ] Advanced analytics charts
- [ ] Email notifications
- [ ] Barcode scanning
- [ ] Multiple currency support
- [ ] Dark mode
- [ ] Backend integration (API ready)
- [ ] Real-time collaboration

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📄 License

MIT License - feel free to use this for your projects!

## 🙏 Acknowledgments

- Font Awesome for icons
- Unsplash for sample product images
- Google Fonts for Inter typeface

## 📞 Support

For questions or support, please open an issue on GitHub.

---

**Built with ❤️ for efficient inventory management**
