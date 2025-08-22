# RAG AI Frontend

A modern React-based web interface for the RAG AI system. Built with React, TypeScript, and Vite, this frontend provides an intuitive chat interface for interacting with your document-based AI assistant.

## Features

- 💬 **Interactive Chat Interface**: Clean, modern chat UI with real-time responses
- 📁 **Document Upload**: Drag-and-drop support for JSON, Markdown, and EPUB files
- 🎨 **Modern UI/UX**: Built with Tailwind CSS and react-chatbotify
- 🔄 **Session Management**: Persistent chat sessions with history
- 🎛️ **Model Switching**: Toggle between Ollama and OpenAI providers
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices
- ⚡ **Fast Performance**: Optimized with Vite build system

## Tech Stack

- **Framework**: React 18.2
- **Language**: TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Chat UI**: react-chatbotify
- **HTTP Client**: Axios
- **Web Server**: Caddy (production)

## Prerequisites

- Node.js 20.11.0 or higher
- npm or yarn package manager
- Backend API running (see [rag-ai_backend](https://github.com/Duatadmin/rag-ai_backend))

## Installation

### Local Development

1. Clone the repository:
```bash
git clone https://github.com/Duatadmin/rag-ai-frontend.git
cd rag-ai-frontend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env to point to your backend API
```

4. Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Production Build

1. Build the application:
```bash
npm run build
```

2. Preview the production build:
```bash
npm run preview
```

## Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
# Backend API URL
VITE_API_URL=https://rag-aibackend-production.up.railway.app

# For local development
# VITE_API_URL=http://localhost:8000
```

## Railway Deployment

This frontend is configured for easy deployment on Railway:

1. Push your code to GitHub
2. Create a new project in Railway
3. Connect your GitHub repository
4. Set the environment variable:
   ```
   VITE_API_URL=https://rag-aibackend-production.up.railway.app
   ```
5. Deploy!

### Railway Configuration

The deployment includes:
- `railway.json` for deployment settings
- `Dockerfile` optimized for production
- `Caddyfile` for serving the SPA with proper routing
- Automatic HTTPS and compression

## Available Scripts

```bash
# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run tests
npm test
npm run test:watch
npm run test:coverage

# Linting and formatting
npm run lint
npm run lint:fix
npm run format
npm run format:check
```

## Project Structure

```
├── src/
│   ├── components/     # React components
│   ├── contexts/       # React contexts
│   ├── hooks/          # Custom React hooks
│   ├── services/       # API service layer
│   ├── types/          # TypeScript type definitions
│   ├── utils/          # Utility functions
│   ├── App.tsx         # Main application component
│   └── main.tsx        # Application entry point
├── public/             # Static assets
├── tests/              # Test files
├── Dockerfile          # Container configuration
├── Caddyfile          # Web server configuration
├── railway.json       # Railway deployment config
└── package.json       # Dependencies and scripts
```

## Usage

1. **Upload Documents**:
   - Click the upload area or drag and drop files
   - Supported formats: JSON, Markdown, EPUB
   - Wait for processing confirmation

2. **Ask Questions**:
   - Type your question in the chat input
   - Press Enter or click Send
   - The AI will respond based on your uploaded documents

3. **Manage Sessions**:
   - Sessions are automatically created and saved
   - Switch between sessions using the session selector
   - Clear sessions when needed

## Support

For issues and questions:
- Open an issue on GitHub
- Check the backend API documentation
- Review the deployment logs in Railway
