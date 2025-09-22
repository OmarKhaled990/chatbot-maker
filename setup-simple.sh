#!/bin/sh

echo "🤖 Chatbot Platform - Simple Setup"
echo "=================================="

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Please run this script from the chatbot-platform directory"
    exit 1
fi

echo "✅ Found project files"

# Create .env file if it doesn't exist
if [ ! -f "server/.env" ]; then
    echo "📝 Creating environment file..."
    cp server/env.example server/.env
    echo "✅ Created server/.env file"
    echo "⚠️  Please edit server/.env and update the configuration"
else
    echo "✅ Environment file already exists"
fi

# Create database directory
mkdir -p server/data
echo "✅ Created database directory"

echo ""
echo "🎉 Setup completed!"
echo ""
echo "📋 Next steps:"
echo "1. Install Node.js and npm on your system"
echo "2. Run: npm run install-all"
echo "3. Edit server/.env with your configuration"
echo "4. Run: npm run dev"
echo ""
echo "🔧 Configuration options:"
echo "   - AI_SERVICE=ollama (for local AI with Ollama)"
echo "   - AI_SERVICE=huggingface (for free Hugging Face API)"
echo "   - OLLAMA_URL=http://localhost:11434 (if using Ollama)"
echo ""
echo "📚 For detailed instructions, see README.md"

