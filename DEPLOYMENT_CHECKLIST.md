# ✅ Tilawa Deployment Checklist

## Current Status

- ✅ Frontend deployed: https://tilawa-website.vercel.app/
- ⏳ Backend needs deployment
- ⏳ Frontend needs backend URL update

## 🚀 Deploy Backend (Choose Option A or B)

### Option A: Deploy from Current Repository

1. **Go to [Vercel](https://vercel.com/new)**
2. **Import your GitHub repository** (`tilawa`)
3. **Project Settings:**
   - Root Directory: `server`
   - Framework Preset: Other
4. **Deploy**
5. **Copy the URL** (e.g., `https://tilawa-server-abc123.vercel.app`)

### Option B: Create Separate Backend Repository

1. **Create new repo** called `tilawa-backend`
2. **Copy server files:**
   ```bash
   cp -r server/* ../tilawa-backend/
   ```
3. **Deploy the new repo** to Vercel
4. **Copy the URL**

## 🔧 Update Frontend

1. **Edit `src/config/api.js`:**

   ```javascript
   const config = {
     development: {
       API_BASE_URL: "http://localhost:3000",
     },
     production: {
       API_BASE_URL: "https://YOUR-BACKEND-URL.vercel.app", // 👈 Replace this
     },
   };
   ```

2. **Commit and push** to trigger frontend redeploy

## 🧪 Test Everything

After both deployments:

1. **Visit your frontend:** https://tilawa-website.vercel.app/
2. **Test Quran features:**
   - Go to `/quran`
   - Click on a surah
   - Try the tafsir (تفسير) button
   - Try downloading verse images
3. **Check console** for any API errors

## 📋 Files Ready for Deployment

Your server directory contains:

- ✅ `download-proxy.js` - Main server file
- ✅ `package.json` - Dependencies and scripts
- ✅ `vercel.json` - Vercel deployment config
- ✅ `README.md` - Documentation
- ✅ `.env.example` - Environment template

## 🆘 Need Help?

If something doesn't work:

1. Check Vercel deployment logs
2. Test API directly: `https://your-backend.vercel.app/`
3. Verify CORS settings in `download-proxy.js`

---

**Ready to deploy!** 🎉
