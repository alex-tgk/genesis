# Content Management System

A comprehensive, production-ready content management system with dynamic content models, a powerful content editor, and a JSON API for content delivery.

## Features

### Content Model Designer
- **Dynamic Content Models**: Create custom content types with flexible field definitions
- **Field Types**: Support for text, textarea, markdown, images, and references to other content
- **Required Fields**: Mark fields as required for data validation
- **Reference Fields**: Create relationships between different content types
- **Slug-based URLs**: SEO-friendly URLs for all content models

### Content Editor
- **Rich Editing Interface**: Material UI-powered interface for creating and editing content
- **Draft/Published Workflow**: Content can be saved as drafts before publishing
- **Live Markdown Preview**: Real-time preview for markdown fields
- **Image Preview**: Visual feedback for image URLs
- **Reference Selection**: Easy dropdown selection for referenced content

### Search & Discovery
- **Full-Text Search**: Search across all content entries
- **Model Filtering**: Filter search results by content model
- **Real-time Results**: Instant search results as you type

### JSON API
- **RESTful API**: Access published content via clean JSON endpoints
- **Model-based Endpoints**: `/api/content/{model-slug}` for all content of a type
- **Entry-specific Endpoints**: `/api/content/{model-slug}/{entry-id}` for individual entries
- **Public Access**: No authentication required for published content

## Technology Stack

- **Frontend**: React 18 with TypeScript
- **UI Framework**: Material UI 5
- **Backend**: Express with TypeScript
- **Build Tool**: Vite
- **Package Manager**: pnpm
- **Routing**: React Router 6
- **Markdown**: react-markdown

## Prerequisites

- **Node.js**: >= 18.0.0
- **pnpm**: >= 8.0.0

To install pnpm globally:
```bash
npm install -g pnpm
```

## Installation

1. **Clone or navigate to the project directory**:
```bash
cd build-a-content
```

2. **Install dependencies**:
```bash
pnpm install
```

## Development

Start both the frontend and backend development servers:

```bash
pnpm dev
```

Or use the convenience script:
```bash
./start.sh    # macOS/Linux
start.bat     # Windows
```

This will start:
- Backend API: http://localhost:3001
- Frontend: http://localhost:5176 (or next available port)

The frontend will automatically proxy API requests to the backend.

## Production Build

Build the application for production:

```bash
pnpm build
```

This creates optimized builds in the `dist/` directory.

Start the production server:

```bash
pnpm start
```

## Project Structure

```
build-a-content/
├── server/                 # Backend Express server
│   ├── index.ts           # Server entry point
│   ├── storage.ts         # In-memory data storage
│   └── routes/            # API route handlers
│       ├── contentModels.ts
│       ├── contentEntries.ts
│       └── api.ts         # Public JSON API
├── src/                   # Frontend React application
│   ├── main.tsx          # React entry point
│   ├── App.tsx           # Main app component
│   ├── api/              # API client functions
│   ├── components/       # Reusable components
│   └── pages/            # Page components
├── shared/               # Shared types between frontend/backend
│   └── types.ts
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Usage Guide

### Creating a Content Model

1. Navigate to "Content Models" in the sidebar
2. Click "New Model"
3. Enter a name (e.g., "Blog Post") and slug (e.g., "blog-post")
4. Add fields by clicking "Add Field":
   - **Text**: Single-line text input
   - **Textarea**: Multi-line text input
   - **Markdown**: Rich text with markdown support
   - **Image**: Image URL with preview
   - **Reference**: Link to another content entry
5. Mark fields as required if needed
6. Click "Save Model"

### Creating Content

1. From the Content Models page, click "Content" on a model card
2. Click "New Entry"
3. Fill in all required fields
4. Toggle "Published" to make content publicly available via API
5. Click "Save Entry"

### Accessing Content via API

Published content is available at:

**All entries for a model:**
```
GET /api/content/{model-slug}
```

Example:
```bash
curl http://localhost:3001/api/content/blog-post
```

**Single entry:**
```
GET /api/content/{model-slug}/{entry-id}
```

Example:
```bash
curl http://localhost:3001/api/content/blog-post/abc-123-def
```

### Searching Content

Use the search box on the Entries page to search across all field values in real-time.

## API Reference

### Admin API (Content Management)

#### Content Models
- `GET /api/models` - List all models
- `GET /api/models/:id` - Get single model
- `POST /api/models` - Create model
- `PUT /api/models/:id` - Update model
- `DELETE /api/models/:id` - Delete model

#### Content Entries
- `GET /api/entries` - List all entries
- `GET /api/entries?modelId={id}` - List entries for a model
- `GET /api/entries/:id` - Get single entry
- `POST /api/entries` - Create entry
- `PUT /api/entries/:id` - Update entry
- `DELETE /api/entries/:id` - Delete entry
- `GET /api/entries/search?q={query}&modelId={id}` - Search entries

### Public API (Content Delivery)

#### Published Content
- `GET /api/content/:modelSlug` - Get all published entries for a model
- `GET /api/content/:modelSlug/:entryId` - Get single published entry

All responses follow this format:
```json
{
  "success": true,
  "data": { ... }
}
```

Or for errors:
```json
{
  "success": false,
  "error": "Error message"
}
```

## Data Storage

The current implementation uses in-memory storage. All data is lost when the server restarts. For production use, replace the `storage.ts` implementation with a real database (e.g., MongoDB, PostgreSQL, MySQL).

## Type Safety

The application is built with TypeScript in strict mode. All types are shared between frontend and backend via the `shared/types.ts` file, ensuring type safety across the entire stack.

## Scripts Reference

- `pnpm dev` - Start development servers (frontend + backend)
- `pnpm dev:client` - Start only frontend dev server
- `pnpm dev:server` - Start only backend dev server
- `pnpm build` - Build for production
- `pnpm build:client` - Build only frontend
- `pnpm build:server` - Build only backend
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm type-check` - Run TypeScript type checking

## Future Enhancements

- User authentication and authorization
- File upload for images (instead of URLs)
- Database persistence (MongoDB, PostgreSQL, etc.)
- Content versioning and revision history
- Webhooks for content changes
- GraphQL API option
- Content localization/i18n
- Rich text WYSIWYG editor
- Bulk operations
- Export/import functionality

## License

MIT

## Support

For issues or questions, please open an issue in the project repository.
