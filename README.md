# Amazon Weekly ASIN Dashboard — Web App

A web application for tracking weekly PPC and Business Report data per ASIN.
Accessible from any browser, anywhere in the world.

---

## 🚀 How to Deploy on Render.com (Free)

### Step 1 — Create GitHub Account
Go to https://github.com and create a free account.

### Step 2 — Upload this project to GitHub
1. Go to https://github.com/new
2. Create a new repository called "amazon-dashboard"
3. Upload all files from this folder

### Step 3 — Create Render Account
Go to https://render.com and sign up for free.

### Step 4 — Deploy Backend API
1. Click "New +" → "Web Service"
2. Connect your GitHub repo
3. Settings:
   - Root Directory: `backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add environment variable:
   - `SECRET_KEY` = any random string
   - `DATA_DIR` = `/data`
5. Add a Disk:
   - Name: dashboard-data
   - Mount Path: /data
   - Size: 1 GB
6. Click "Create Web Service"
7. Wait for deploy → copy your API URL (e.g. https://amazon-dashboard-api.onrender.com)

### Step 5 — Deploy Frontend
1. Click "New +" → "Static Site"
2. Connect your GitHub repo
3. Settings:
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `build`
4. Add environment variable:
   - `REACT_APP_API_URL` = your backend URL from Step 4
5. Click "Create Static Site"
6. Wait for deploy → you'll get your URL!

---

## 📖 How to Use

1. Open your web app URL in any browser
2. Register with your email and password
3. Create an account (e.g. "Rushmore Rose")
4. Enter a date (e.g. "11 Jan – 17 Jan")
5. Click "Upload New Week" and select your Excel file
6. View data in the dashboard!

---

## 📊 Features
- ✅ Login/Register with email & password
- ✅ Each user sees only their own accounts
- ✅ Upload weekly Excel files (TACOS + BR + STR + Naming tabs)
- ✅ Product View: Parent → Child → Week (collapsible)
- ✅ Search Terms View: Portfolio → Match Type → Targeting → Week
- ✅ Sorted by Spend (highest first)
- ✅ Export to Excel
- ✅ Works on any device/browser
