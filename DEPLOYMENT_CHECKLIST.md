# ✅ Railway Deployment Checklist

Use this checklist to ensure smooth deployment.

## 📋 Pre-Deployment

- [ ] **Code is working locally**
  - [ ] Backend starts without errors
  - [ ] Can login with demo accounts
  - [ ] Products load correctly
  - [ ] Sales can be recorded
  - [ ] All pages accessible

- [ ] **Environment files prepared**
  - [ ] `.env.example` exists (without sensitive data)
  - [ ] `.gitignore` includes `.env`
  - [ ] All sensitive data removed from code

- [ ] **Dependencies documented**
  - [ ] `requirements.txt` is up to date
  - [ ] All imports work
  - [ ] No local-only dependencies

- [ ] **Railway configuration files**
  - [ ] `Procfile` created
  - [ ] `railway.json` created
  - [ ] `nixpacks.toml` created

## 🔐 Security Check

- [ ] **Credentials secured**
  - [ ] No passwords in code
  - [ ] No API keys in code
  - [ ] `.env` file in `.gitignore`

- [ ] **Secret key generated**
  - [ ] Generated secure random key
  - [ ] Ready to add to Railway env vars
  - [ ] Different from development key

- [ ] **Database secured**
  - [ ] Supabase RLS policies active
  - [ ] Using pooler connection (more stable)
  - [ ] Connection string ready

## 📤 Git & GitHub

- [ ] **Repository ready**
  - [ ] Git initialized
  - [ ] All files committed
  - [ ] `.gitignore` working
  - [ ] No `.env` file in git

- [ ] **GitHub repository**
  - [ ] Repository created on GitHub
  - [ ] Code pushed to GitHub
  - [ ] Repository is accessible

## 🚂 Railway Setup

- [ ] **Account & Project**
  - [ ] Railway account created
  - [ ] GitHub connected to Railway
  - [ ] New project created
  - [ ] Repository linked

- [ ] **Environment Variables Set**
  ```
  - [ ] DATABASE_URL
  - [ ] SECRET_KEY
  - [ ] ALGORITHM
  - [ ] ACCESS_TOKEN_EXPIRE_MINUTES
  - [ ] API_V1_STR
  - [ ] PROJECT_NAME
  - [ ] ALLOWED_ORIGINS
  - [ ] ENVIRONMENT=production
  ```

- [ ] **Deployment**
  - [ ] First deployment initiated
  - [ ] Build logs checked
  - [ ] No errors in build
  - [ ] Deployment successful

## 🧪 Post-Deployment Testing

- [ ] **Basic functionality**
  - [ ] Health endpoint works: `/health`
  - [ ] Login page loads: `/login.html`
  - [ ] Can login as admin
  - [ ] Products page loads
  - [ ] Can view products

- [ ] **Full functionality**
  - [ ] Can add new product
  - [ ] Can update product
  - [ ] Can record sale
  - [ ] Sales history shows
  - [ ] Activity logs working
  - [ ] Worker accounts work
  - [ ] Location filtering works

- [ ] **Performance**
  - [ ] Pages load in reasonable time (<3s)
  - [ ] No timeout errors
  - [ ] Database queries work
  - [ ] No 500 errors

- [ ] **Security**
  - [ ] Cannot access admin pages as worker
  - [ ] Workers only see their location
  - [ ] JWT authentication working
  - [ ] Logout works

## 🌐 Access & Sharing

- [ ] **Domain**
  - [ ] Railway domain generated
  - [ ] Domain accessible
  - [ ] HTTPS working
  - [ ] (Optional) Custom domain configured

- [ ] **User access**
  - [ ] Demo credentials shared
  - [ ] URL shared with users
  - [ ] Access tested from different devices
  - [ ] Mobile access verified

## 📊 Monitoring

- [ ] **Railway dashboard**
  - [ ] Logs accessible
  - [ ] No repeated errors
  - [ ] Usage within limits
  - [ ] Deployment status healthy

- [ ] **Database**
  - [ ] Supabase dashboard checked
  - [ ] Connections stable
  - [ ] No errors in logs
  - [ ] Query performance acceptable

## 🔧 Configuration

- [ ] **CORS properly configured**
  - [ ] Frontend can access API
  - [ ] No CORS errors in console
  - [ ] Appropriate origins allowed

- [ ] **Frontend API URL**
  - [ ] Auto-detection working
  - [ ] Points to Railway URL
  - [ ] Logged in console

## 📝 Documentation

- [ ] **Deployment documented**
  - [ ] Railway URL noted
  - [ ] Environment variables backed up (securely)
  - [ ] Admin credentials documented
  - [ ] Deployment date noted

- [ ] **User guide**
  - [ ] Demo accounts listed
  - [ ] Access instructions clear
  - [ ] Support contact provided

## 🎯 Final Checks

- [ ] **Complete testing**
  - [ ] Admin workflow tested end-to-end
  - [ ] Worker workflow tested end-to-end
  - [ ] All locations tested
  - [ ] Data persists correctly

- [ ] **Backup plan**
  - [ ] Database backup available
  - [ ] Can rollback if needed
  - [ ] Local version still works

- [ ] **Go-live ready**
  - [ ] All stakeholders notified
  - [ ] Support plan in place
  - [ ] Monitoring set up

---

## 🚀 Deployment Commands Summary

```bash
# 1. Commit and push
git add .
git commit -m "Prepare for Railway deployment"
git push origin main

# 2. On Railway:
# - Connect GitHub repo
# - Add environment variables
# - Deploy

# 3. Test deployment
curl https://your-app.up.railway.app/health

# 4. Access login
https://your-app.up.railway.app/login.html
```

---

## ⚠️ Common Issues

### "Build failed"
- Check Railway logs
- Verify requirements.txt
- Check Python version compatibility

### "Database connection failed"
- Verify DATABASE_URL is correct
- Check Supabase allows Railway IPs
- Try pooler connection instead of direct

### "502 Bad Gateway"
- Wait 2-3 minutes (deployment in progress)
- Check port binding (should use $PORT)
- Verify uvicorn command in Procfile

### "CORS errors"
- Update ALLOWED_ORIGINS
- Check frontend API URL
- Verify Railway URL is correct

---

## ✅ Deployment Complete!

When all items checked:
- ✅ System is live
- ✅ Users can access
- ✅ Data is secure
- ✅ Performance is good

**Railway URL:** `https://your-app.up.railway.app`

**Share with users:**
- URL for access
- Demo credentials
- Support contact

🎉 **Congratulations! Your system is deployed!**
