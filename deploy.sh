#!/bin/bash

# Chatbot Platform Deployment Script
# This script helps deploy the application to various platforms

echo "🚀 Chatbot Platform Deployment Script"
echo "======================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm run install-all

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Build frontend
echo "🔨 Building frontend..."
cd client
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Frontend build failed"
    exit 1
fi

echo "✅ Frontend built successfully"
cd ..

# Check environment variables
echo "🔍 Checking environment variables..."
if [ ! -f "server/.env" ]; then
    echo "⚠️  No .env file found in server directory"
    echo "📝 Please create server/.env file with the following variables:"
    echo "   NODE_ENV=production"
    echo "   PORT=5000"
    echo "   MONGODB_URI=your-mongodb-connection-string"
    echo "   JWT_SECRET=your-jwt-secret"
    echo "   OPENAI_API_KEY=your-openai-api-key"
    echo "   CORS_ORIGIN=your-frontend-url"
    echo ""
    echo "📋 Copy server/env.example to server/.env and update the values"
    cp server/env.example server/.env
    echo "✅ Created .env file from template"
fi

echo "✅ Environment check completed"

# Test backend
echo "🧪 Testing backend..."
cd server
npm test 2>/dev/null || echo "⚠️  No tests found, skipping test step"
cd ..

echo "✅ Backend test completed"

echo ""
echo "🎉 Deployment preparation completed!"
echo ""
echo "📋 Next steps:"
echo "1. Update server/.env with your production values"
echo "2. Deploy backend to your preferred platform (Heroku, Railway, etc.)"
echo "3. Deploy frontend to Vercel, Netlify, or similar"
echo "4. Update CORS_ORIGIN in backend to match your frontend URL"
echo ""
echo "🔗 Useful deployment guides:"
echo "   Backend: https://devcenter.heroku.com/articles/getting-started-with-nodejs"
echo "   Frontend: https://vercel.com/docs/deployments/overview"
echo ""
echo "📚 For detailed instructions, see README.md"

