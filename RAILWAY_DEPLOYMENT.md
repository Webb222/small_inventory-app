# 🚂 Railway Deployment Guide

## 📋 Prerequisites

- [ ] Railway account (sign up at https://railway.app)
- [ ] GitHub account (for deploying from repository)
- [ ] Supabase database already set up ✅
- [ ] Code ready to deploy ✅

---

## 🚀 Step-by-Step Deployment

### Step 1: Push Code to GitHub

**If you haven't already:**

```bash
cd c:\Users\HP\Desktop\Inventory_system

# Initialize git (if not done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - OilPro Inventory System"

# Create GitHub repository and push
# (Follow GitHub instructions to create new repo)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

---

### Step 2: Create New Project on Railway

1. Go to https://railway.app
2. Click **"Start a New Project"**
3. Select **"Deploy from GitHub repo"**
4. Connect your GitHub account (if not connected)
5. Select your repository: `YOUR_REPO`
6. Railway will auto-detect the project

---

### Step 3: Configure Environment Variables

In Railway dashboard, go to **Variables** tab and add:

#### Required Variables:

```bash
DATABASE_URL=postgresql://postgres.tqklvilwcltpwzyapgxi:DAdlhXttfkBuOuQF@aws-1-eu-west-1.pooler.supabase.com:5432/postgres

SECRET_KEY=your-super-secret-key-change-this-to-something-random

ALGORITHM=HS256

ACCESS_TOKEN_EXPIRE_MINUTES=30

API_V1_STR=/api/v1

PROJECT_NAME=OilPro Inventory API

ALLOWED_ORIGINS=*

ENVIRONMENT=production
```

**Important Notes:**
- ✅ Use your actual Supabase DATABASE_URL
- ⚠️ Generate a secure SECRET_KEY (use: `openssl rand -hex 32`)
- ⚠️ Replace `ALLOWED_ORIGINS=*` with your actual frontend URL after deployment

---

### Step 4: Deploy

1. Railway will automatically deploy after detecting the repo
2. Check **Deployments** tab for build logs
3. Wait for deployment to complete (usually 2-3 minutes)

---

### Step 5: Get Your Deployment URL

1. In Railway dashboard, go to **Settings** tab
2. Click **Generate Domain** under "Networking"
3. You'll get a URL like: `https://your-app.up.railway.app`

**Save this URL!** This is your backend API.

---

### Step 6: Test Your Deployment

**Test health endpoint:**
```
https://your-app.up.railway.app/health
```

Should return:
```json
{
  "status": "healthy",
  "database": "postgresql"
}
```

**Test login page:**
```
https://your-app.up.railway.app/login.html
```

---

### Step 7: Update Frontend (If Needed)

Your `api.js` now auto-detects Railway deployment, so it should work automatically.

**To verify:**
1. Open browser console (F12)
2. Load the page
3. Check console for: `📡 API Base URL: https://your-app.up.railway.app/api/v1`

If not auto-detected, manually set:
```javascript
localStorage.setItem('BACKEND_URL', 'https://your-app.up.railway.app/api/v1')
```

---

## 🔐 Security Checklist

After deployment:

### 1. Generate Secure SECRET_KEY

```bash
# On Windows (PowerShell)
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})

# Or use online generator
# https://randomkeygen.com/
```

Update in Railway Variables.

### 2. Restrict CORS Origins

After you know your frontend URL, update `ALLOWED_ORIGINS`:

```bash
ALLOWED_ORIGINS=https://your-frontend.vercel.app,https://your-domain.com
```

### 3. Review Supabase RLS Policies

We already optimized them, but verify they're active:
```bash
cd backend
python check_rls_policies.py
```

---

## 📊 Monitoring

### Check Logs

In Railway dashboard:
1. Click on your service
2. Go to **Logs** tab
3. Monitor for errors

### Common Issues

**"Database connection failed"**
- Check DATABASE_URL is correct
- Verify Supabase allows connections from Railway IPs

**"SECRET_KEY not set"**
- Add SECRET_KEY to Railway environment variables

**"CORS error"**
- Update ALLOWED_ORIGINS to include your frontend domain

---

## 🔄 Updating Your Deployment

**Method 1: Push to GitHub (Automatic)**
```bash
git add .
git commit -m "Update: description of changes"
git push
```
Railway will automatically redeploy.

**Method 2: Manual Redeploy**
1. Go to Railway dashboard
2. Click **Deployments**
3. Click **Deploy** on latest commit

---

## 💰 Cost

**Railway Pricing:**
- Free tier: $5 worth of usage (~500 hours)
- After free tier: Pay-as-you-go ($0.000231/min)
- Hobby plan: $5/month

**Supabase:**
- Current: Free tier (pauses after inactivity)
- For production: Upgrade to Pro ($25/month) for no pausing

---

## 🧪 Testing After Deployment

### Test Checklist:

- [ ] Health endpoint works: `/health`
- [ ] Login page loads: `/login.html`
- [ ] Can login with demo account: `admin` / `admin123`
- [ ] Products page loads
- [ ] Can add new product
- [ ] Can record sale
- [ ] Sales history loads
- [ ] Activity logs show up
- [ ] All 4 locations work
- [ ] Worker accounts restricted to their location

---

## 🌐 Custom Domain (Optional)

To use your own domain (e.g., `inventory.yourdomain.com`):

1. In Railway: Settings → Networking → Custom Domain
2. Add your domain
3. Update DNS records at your domain provider:
   - Type: `CNAME`
   - Name: `inventory` (or `@` for root)
   - Value: `your-app.up.railway.app`
4. Wait for DNS propagation (5-30 minutes)

---

## 📱 Mobile/Tablet Access

Once deployed on Railway:
- Access from anywhere: `https://your-app.up.railway.app/login.html`
- No network configuration needed
- Works on 3G/4G/5G/WiFi
- Save to home screen for app-like experience

---

## 🔥 Performance on Railway

Expected performance:
- **First query** (cold start): 2-3 seconds
- **Subsequent queries**: 0.5-1 second
- **With Supabase Pro** (no pause): <0.5 seconds

Railway keeps your app warm with regular requests.

---

## 🆘 Troubleshooting

### "Application failed to respond"
**Check:**
1. Logs for error messages
2. DATABASE_URL is correct
3. All environment variables are set
4. Port binding (should use $PORT automatically)

### "502 Bad Gateway"
**Solution:**
- Wait 2-3 minutes (deployment still in progress)
- Check build logs for errors
- Verify requirements.txt has all dependencies

### "Database connection timeout"
**Solution:**
- Use pooler connection (not direct) for better stability
- Check Supabase status page
- Verify DATABASE_URL format

---

## 📝 Environment Variables Reference

| Variable | Value | Required | Notes |
|----------|-------|----------|-------|
| DATABASE_URL | Supabase connection string | ✅ Yes | Use pooler URL |
| SECRET_KEY | Random 32-char string | ✅ Yes | Generate securely |
| ALGORITHM | HS256 | ✅ Yes | JWT algorithm |
| ACCESS_TOKEN_EXPIRE_MINUTES | 30 | ✅ Yes | Token expiry |
| API_V1_STR | /api/v1 | ✅ Yes | API prefix |
| PROJECT_NAME | OilPro Inventory API | No | Display name |
| ALLOWED_ORIGINS | * or specific URLs | ✅ Yes | CORS config |
| ENVIRONMENT | production | ✅ Yes | Environment flag |

---

## ✅ Deployment Complete!

Once deployed:
1. ✅ Share the URL with users
2. ✅ They can access from any device
3. ✅ Login with demo accounts
4. ✅ System works globally

**Your Railway URL:**
```
https://your-app.up.railway.app
```

**Login credentials:**
- Admin: `admin` / `admin123`
- Workers: `otun`, `ikere`, `ado`, `oye` / `worker123`

---

## 🎓 Next Steps

1. **Share access**: Send Railway URL to users
2. **Monitor usage**: Check Railway dashboard for metrics
3. **Backup data**: Regular database backups via Supabase
4. **Scale if needed**: Railway auto-scales, or upgrade Supabase plan
5. **Custom domain**: Add your own domain for professional URL

---

**Need help?** Check Railway logs and Supabase dashboard for issues.

🎉 **Congratulations! Your inventory system is now live!**
