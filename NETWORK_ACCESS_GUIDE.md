# 🌐 Network Access Setup Guide

## Problem
Login doesn't work on other devices because the backend is only accessible from your computer (`localhost`).

## Solution
Make your backend accessible on your local network so other devices can connect.

---

## 🚀 Quick Setup (3 Steps)

### Step 1: Get Your Computer's IP Address

**Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" under your active network adapter (usually starts with `192.168.x.x` or `10.0.x.x`)

Example output:
```
Wireless LAN adapter Wi-Fi:
   IPv4 Address. . . . . . . . . . . : 192.168.1.100
```

**Your IP**: `192.168.1.100` (example)

---

### Step 2: Start Backend on Network

**Current command (only localhost):**
```bash
cd backend
uvicorn main:app --reload
```

**New command (accessible from network):**
```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

✅ Backend is now accessible from other devices!

---

### Step 3: Configure Frontend (Choose One Method)

#### **Method A: Use Setup Page (Easiest)**

1. Open in browser: `http://localhost:8000/setup_network_access.html`
2. Click "Detect My IP"
3. Click "Save Configuration"
4. Click "Test Connection"
5. Done!

#### **Method B: Manual Configuration**

On each device (phone, tablet, other computer):

1. Open browser console (F12)
2. Run:
   ```javascript
   localStorage.setItem('BACKEND_URL', 'http://192.168.1.100:8000/api/v1')
   ```
   (Replace `192.168.1.100` with your actual IP)
3. Reload page

---

## 🔥 Firewall Configuration (If Connection Fails)

### Windows Firewall

1. Open **Windows Defender Firewall**
2. Click **"Advanced settings"**
3. Click **"Inbound Rules"** → **"New Rule"**
4. Select **"Port"** → Click **Next**
5. Enter port **8000** → Click **Next**
6. Select **"Allow the connection"** → Click **Next**
7. Apply to all profiles → Click **Next**
8. Name it **"OilPro Backend"** → Click **Finish**

---

## 📱 Access from Other Devices

Once configured, access from any device on the same WiFi:

```
http://192.168.1.100:8000/login.html
```
(Replace with your actual IP)

---

## 🧪 Testing

### Test Backend is Running:
```
http://192.168.1.100:8000/health
```

Should return:
```json
{
  "status": "healthy",
  "database": "postgresql"
}
```

### Test Login:
1. Go to login page
2. Use demo credentials:
   - Admin: `admin` / `admin123`
   - Worker: `otun` / `worker123`

---

## 🔧 Troubleshooting

### "Cannot connect to backend"
1. ✅ Check backend is running
2. ✅ Check you're using correct IP address
3. ✅ Check all devices on same WiFi
4. ✅ Check Windows Firewall allows port 8000
5. ✅ Try accessing health endpoint: `http://YOUR_IP:8000/health`

### "Login works on main computer but not other devices"
- Run the setup page and configure backend URL
- Or manually set it in browser console (see Method B above)

### "Slow login on other devices"
- This is normal - keep-alive service helps
- First login after idle: 2-3 seconds
- Subsequent logins: <1 second

---

## 📊 Network Setup Checklist

- [ ] Backend started with `--host 0.0.0.0`
- [ ] Got computer's IP address (e.g., 192.168.1.100)
- [ ] Firewall allows port 8000
- [ ] All devices on same WiFi network
- [ ] Frontend configured with backend URL (via setup page or manual)
- [ ] Tested health endpoint returns success
- [ ] Tested login works

---

## 🎯 For Production/Deployment

If you want to deploy this to a server accessible from internet:

1. **Deploy backend** to a cloud service (Heroku, Railway, Render, etc.)
2. **Update `api.js`** to use production URL
3. **Enable HTTPS** for security
4. **Update CORS** settings in backend `main.py`

For now, this local network setup is perfect for testing and internal use!

---

## 💡 Summary

**What we fixed:**
- ❌ Before: `API_BASE_URL = 'http://127.0.0.1:8000/api/v1'` (localhost only)
- ✅ After: Auto-detects and uses configured backend URL

**How it works:**
1. Backend runs on `0.0.0.0` (all network interfaces)
2. Frontend uses configured IP (e.g., `192.168.1.100`)
3. Any device on same WiFi can access
4. Login uses database (already working ✅)

**Start using:**
```bash
# Terminal 1: Keep-alive service
cd backend
python keep_alive_service.py

# Terminal 2: Backend with network access
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Then access from any device: `http://YOUR_IP:8000/login.html`
