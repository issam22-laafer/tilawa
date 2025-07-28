# Tilawa Backend Deployment

This is the backend API server for the Tilawa Islamic application.

## Deployment Steps

### 1. Deploy to Vercel

1. Create a new Vercel project for the backend
2. Connect your GitHub repository
3. Set the root directory to `server/`
4. Deploy the project

### 2. Update Frontend Configuration

After deploying the backend, update the `src/config/api.js` file in your frontend:

```javascript
const config = {
  development: {
    API_BASE_URL: "http://localhost:3000",
  },
  production: {
    API_BASE_URL: "https://your-actual-backend-url.vercel.app", // Replace with your backend URL
  },
};
```

### 3. Redeploy Frontend

After updating the API configuration, redeploy your frontend at https://tilawa-website.vercel.app/

## API Endpoints

- `GET /` - Health check
- `GET /api/tafseer/:tafsir/:surah/:ayah` - Get tafsir for specific ayah
- `GET /api/tafasir` - Get list of available tafsir sources
- `GET /download-image?id=:id&number=:number` - Download Quran verse image

## Environment Variables

No additional environment variables are required. The server automatically detects the PORT from the hosting environment.
