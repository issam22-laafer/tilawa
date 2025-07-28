# Tilawa Backend API

Backend API server for the Tilawa Islamic application.

## Quick Deploy to Vercel

1. **One-click deploy:**
   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

2. **Manual deploy steps:**
   - Create a new repository for this backend code
   - Copy all files from this `server/` directory to the new repo
   - Connect the new repo to Vercel
   - Deploy

## API Endpoints

- `GET /` - Health check endpoint
- `GET /api/tafseer/:tafsir/:surah/:ayah` - Get Quran interpretation for specific verse
- `GET /api/tafasir` - Get list of available interpretation sources
- `GET /download-image?id=:id&number=:number` - Download Quran verse image

## Environment

- **Node.js**: 18+
- **Framework**: Express.js
- **Deployment**: Vercel serverless functions

## CORS Configuration

Configured to accept requests from:

- `https://tilawa-website.vercel.app` (production frontend)
- `http://localhost:5173` (development frontend)
- `http://localhost:3000` (local testing)

## After Deployment

1. Get your deployed backend URL (e.g., `https://tilawa-backend.vercel.app`)
2. Update the frontend `src/config/api.js` file with the new URL
3. Redeploy your frontend

## Local Development

```bash
npm install
npm start
```

Server will run on `http://localhost:3000`
