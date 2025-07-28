#!/bin/bash

# Tilawa Backend Deployment Script

echo "🕌 Deploying Tilawa Backend Server..."

# Check if we're in the right directory
if [ ! -f "download-proxy.js" ]; then
    echo "❌ Error: Please run this script from the server/ directory"
    echo "📁 Current files:"
    ls -la
    exit 1
fi

echo "✅ Found server files"
echo "📦 Installing dependencies..."

# Install dependencies
npm install

echo "🚀 Server ready for deployment!"
echo ""
echo "Next steps:"
echo "1. 🌐 Deploy this directory to Vercel"
echo "2. 📝 Copy your deployed URL"
echo "3. 🔧 Update frontend config with your backend URL"
echo ""
echo "Manual deployment:"
echo "- Create new Vercel project"
echo "- Connect this directory to Vercel"
echo "- Deploy"
echo ""
echo "Your backend will be available at: https://your-project-name.vercel.app"
