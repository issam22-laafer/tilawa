# 🚀 Step-by-Step Deployment Guide

## Option 1: Quick Deploy (Recommended)

### 1. Deploy Backend to Vercel

1. **Go to [Vercel](https://vercel.com/new)**
2. **Import your repository** or create a new one with just the server files
3. **Root Directory**: Set to `server/` (if deploying from main repo)
4. **Framework Preset**: Other
5. **Click Deploy**

### 2. Get Your Backend URL

After deployment, you'll get a URL like:

```
https://tilawa-backend-xyz123.vercel.app
```

### 3. Update Frontend Configuration

Edit `src/config/api.js` in your frontend project:

```javascript
const config = {
  development: {
    API_BASE_URL: "http://localhost:3000",
  },
  production: {
    API_BASE_URL: "https://tilawa-backend-xyz123.vercel.app", // 👈 Your actual URL here
  },
};
```

### 4. Redeploy Frontend

Push changes to your frontend repository to trigger a new deployment.

## Option 2: Separate Repository (Alternative)

1. **Create new repository** called `tilawa-backend`
2. **Copy server files** to the new repo:
   ```bash
   cp -r server/* /path/to/tilawa-backend/
   ```
3. **Deploy the new repository** to Vercel
4. **Update frontend config** with the new URL

## Testing Your Deployment

Visit your backend URL endpoints:

- `https://your-backend.vercel.app/` - Health check
- `https://your-backend.vercel.app/api/tafasir` - Test API

## Troubleshooting

### CORS Issues

- Backend is configured for `https://tilawa-website.vercel.app`
- If you change frontend domain, update CORS in `download-proxy.js`

### API Not Working

- Check backend logs in Vercel dashboard
- Verify frontend is using correct API_BASE_URL
- Test endpoints directly in browser

### Local Development

```bash
cd server/
npm install
npm start
```

## Need Help?

1. Check Vercel deployment logs
2. Test API endpoints directly
3. Verify CORS configuration matches your frontend domain
