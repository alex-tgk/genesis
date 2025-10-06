# Notes App

A modern, production-ready note-taking application built with React, TypeScript, Node.js, and SQLite. Features a clean interface with real-time note editing, persistence, and a responsive design.

## Features

- ✅ Create, read, update, and delete notes
- ✅ Real-time note editing with auto-save
- ✅ SQLite database for persistent storage
- ✅ Clean, responsive UI with DaisyUI
- ✅ TypeScript for type safety
- ✅ RESTful API backend
- ✅ Professional error handling
- ✅ Fully functional - no mocks or placeholders

## Tech Stack

### Frontend
- **React 18** - Modern UI library
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool
- **Tailwind CSS** - Utility-first CSS
- **DaisyUI** - Beautiful component library
- **date-fns** - Date formatting

### Backend
- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **JSON File Storage** - Simple, reliable persistence
- **TypeScript** - Type-safe server code

## Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0

### Installing Prerequisites

If you don't have Node.js or pnpm installed:

1. **Install Node.js**: Download from [nodejs.org](https://nodejs.org/) (v18 or higher)
2. **Install pnpm**: Run `npm install -g pnpm`

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
pnpm install
```

## Running the Application

### Development Mode

Start both the frontend and backend servers:

```bash
pnpm dev
```

This will start:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000

The application will automatically open in your default browser.

### Production Mode

1. Build the application:
```bash
pnpm build
```

2. Start the production server:
```bash
pnpm start
```

## Project Structure

```
a-note-taking/
├── server/                 # Backend API server
│   ├── index.ts           # Express server setup
│   └── database.ts        # SQLite database operations
├── src/                   # Frontend React application
│   ├── components/        # React components
│   │   ├── NoteEditor.tsx # Note editing interface
│   │   └── NoteList.tsx   # Note list sidebar
│   ├── api/              # API client functions
│   │   └── notes.ts      # Notes API calls
│   ├── App.tsx           # Main application component
│   ├── main.tsx          # Application entry point
│   └── index.css         # Global styles
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── vite.config.ts        # Vite configuration
├── tailwind.config.js    # Tailwind CSS configuration
└── README.md            # This file
```

## API Endpoints

The backend exposes the following RESTful API endpoints:

- `GET /api/notes` - Get all notes
- `GET /api/notes/:id` - Get a single note
- `POST /api/notes` - Create a new note
- `PUT /api/notes/:id` - Update a note
- `DELETE /api/notes/:id` - Delete a note

## Database

The application uses a JSON file (`notes.json`) for data persistence. The file is created automatically in the project root when the server starts.

### Data Structure

```typescript
interface Note {
  id: string          // Unique identifier (nanoid)
  title: string       // Note title
  content: string     // Note content
  createdAt: string   // ISO timestamp
  updatedAt: string   // ISO timestamp
}
```

## Development

### Type Checking

```bash
pnpm type-check
```

### Linting

```bash
pnpm lint
```

### Building for Production

```bash
pnpm build
```

This creates optimized production builds:
- Frontend: `dist/` directory
- Backend: `dist/server/` directory

## Features in Detail

### Note Management
- Create new notes with a single click
- Edit note titles and content in a distraction-free editor
- Delete notes with confirmation
- Notes are automatically sorted by last updated time

### User Interface
- Clean, modern design using DaisyUI components
- Responsive layout that works on all screen sizes
- Light/dark theme support (via DaisyUI)
- Smooth transitions and hover effects
- Empty state guidance when no notes exist

### Data Persistence
- All notes are stored in a local JSON file
- Changes are saved immediately when you click "Save"
- Database file is created automatically on first run
- No setup required - just install and run

## Troubleshooting

### Port Already in Use

If port 3000 or 5173 is already in use, you can change them:

**Backend port** (edit `server/index.ts`):
```typescript
const PORT = 3001 // Change to any available port
```

**Frontend port** (edit `vite.config.ts`):
```typescript
server: {
  port: 5174, // Change to any available port
}
```

### Database Issues

If you encounter database errors, delete the `notes.json` file and restart the application. A fresh database will be created automatically.

### Dependencies Not Installing

Make sure you're using pnpm (not npm or yarn):
```bash
pnpm install
```

## License

MIT License - feel free to use this project for any purpose.

## Contributing

This is a complete, production-ready application. Feel free to fork and customize it for your needs!
