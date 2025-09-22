# Chatbot Platform

A modern, full-stack chatbot platform built with Node.js, Express, React, and OpenAI integration. This platform allows users to create AI-powered chatbots with customizable settings, file uploads, and real-time chat functionality.

## Features

### Core Functionality
- **User Authentication**: JWT-based authentication with user registration and login
- **Project Management**: Create and manage multiple AI chatbot projects
- **Customizable AI Settings**: Configure model, temperature, max tokens, and system prompts
- **Real-time Chat Interface**: Interactive chat sessions with AI assistants
- **File Upload Support**: Upload files to projects using OpenAI Files API
- **Session Management**: Create, manage, and delete chat sessions

### Technical Features
- **Scalable Architecture**: Support for multiple users and concurrent projects
- **Security**: Protected routes, input validation, and secure authentication
- **Performance**: Optimized for low-latency chat responses
- **Error Handling**: Graceful error handling and user feedback
- **Responsive Design**: Modern UI that works on desktop and mobile

## Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **OpenAI API** for AI responses
- **Multer** for file uploads
- **Express Validator** for input validation
- **Helmet** for security headers
- **Rate Limiting** for API protection

### Frontend
- **React 18** with functional components and hooks
- **React Router** for navigation
- **React Query** for data fetching and caching
- **React Hook Form** for form management
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **React Hot Toast** for notifications

## Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (v16 or higher)
- **MongoDB** (local installation or MongoDB Atlas)
- **OpenAI API Key**

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd chatbot-platform
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the `server` directory:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/chatbot-platform
   JWT_SECRET=your-super-secret-jwt-key-here
   OPENAI_API_KEY=your-openai-api-key-here
   CORS_ORIGIN=http://localhost:3000
   ```

4. **Start MongoDB**
   
   Make sure MongoDB is running on your system. If using MongoDB Atlas, update the `MONGODB_URI` in your `.env` file.

5. **Run the application**
   ```bash
   npm run dev
   ```

   This will start both the backend server (port 5000) and frontend development server (port 3000).

## Usage

### Getting Started

1. **Register an Account**
   - Navigate to `http://localhost:3000/register`
   - Create a new account with your email and password

2. **Create a Project**
   - After logging in, click "New Project"
   - Configure your AI settings:
     - Choose a model (GPT-3.5 Turbo, GPT-4, or GPT-4 Turbo Preview)
     - Set temperature (0-2)
     - Set max tokens (1-4000)
     - Write a custom system prompt

3. **Start Chatting**
   - Open your project
   - Click "New Chat" to start a conversation
   - Type messages and get AI responses in real-time

4. **Upload Files** (Optional)
   - In your project, click "Upload File"
   - Select supported file types (TXT, PDF, CSV, JSON, MD, DOCX, XLSX, PPTX)
   - Files are processed by OpenAI and can be referenced in conversations

### API Endpoints

#### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

#### Projects
- `GET /api/projects` - Get all user projects
- `POST /api/projects` - Create a new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

#### Chat
- `POST /api/chat/sessions` - Create chat session
- `GET /api/chat/sessions/:id` - Get session details
- `POST /api/chat/sessions/:id/messages` - Send message
- `DELETE /api/chat/sessions/:id` - Delete session

#### Files
- `POST /api/files/upload/:projectId` - Upload file
- `GET /api/files/:projectId` - Get project files
- `DELETE /api/files/:projectId/:fileId` - Delete file

## Configuration

### OpenAI API Setup

1. Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Add it to your `.env` file as `OPENAI_API_KEY`
3. Ensure you have sufficient credits in your OpenAI account

### Database Configuration

The application uses MongoDB. You can either:

1. **Local MongoDB**: Install MongoDB locally and use `mongodb://localhost:27017/chatbot-platform`
2. **MongoDB Atlas**: Create a free cluster and update the connection string

### Security Configuration

- Change the `JWT_SECRET` to a strong, random string
- Update `CORS_ORIGIN` to match your frontend URL in production
- Consider using environment-specific configurations

## Deployment

### Backend Deployment

1. **Prepare for production**
   ```bash
   cd server
   npm install --production
   ```

2. **Set production environment variables**
   - Update `NODE_ENV=production`
   - Use production MongoDB URI
   - Set secure JWT secret

3. **Deploy to your preferred platform** (Heroku, Railway, DigitalOcean, etc.)

### Frontend Deployment

1. **Build the application**
   ```bash
   cd client
   npm run build
   ```

2. **Deploy the build folder** to platforms like:
   - Vercel
   - Netlify
   - AWS S3 + CloudFront

### Environment Variables for Production

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/chatbot-platform
JWT_SECRET=your-production-jwt-secret
OPENAI_API_KEY=your-openai-api-key
CORS_ORIGIN=https://your-frontend-domain.com
```

## Architecture

### Backend Architecture
```
server/
├── config/          # Database configuration
├── middleware/       # Authentication and other middleware
├── models/          # MongoDB models (User, Project, ChatSession)
├── routes/          # API route handlers
└── index.js         # Main server file
```

### Frontend Architecture
```
client/
├── src/
│   ├── components/  # Reusable UI components
│   ├── contexts/    # React contexts (Auth)
│   ├── pages/       # Page components
│   ├── services/    # API service layer
│   └── App.js       # Main app component
```

### Database Schema

- **Users**: Authentication and profile information
- **Projects**: AI chatbot configurations and settings
- **ChatSessions**: Individual chat conversations
- **Messages**: Individual messages within sessions

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/your-repo/chatbot-platform/issues) page
2. Create a new issue with detailed information
3. Contact the development team

## Roadmap

- [ ] Analytics dashboard
- [ ] Team collaboration features
- [ ] Custom AI model training
- [ ] Advanced file processing
- [ ] Webhook integrations
- [ ] Mobile app support

---

Built with ❤️ using modern web technologies.

