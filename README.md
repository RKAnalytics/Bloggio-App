[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/-LLdhYKz)
# Blogging Application - Full Stack Project

A full-stack blogging application with a React (Vite) frontend and a Node.js/Express backend using PostgreSQL. **Frontend and backend are completely independent.**

## Project Structure

```
dbms-project-l-1/
├── frontend/        # React + Vite client application (Port 5173)
│   ├── src/
│   │   ├── pages/          # React pages with mock data
│   │   ├── components/     # Reusable components
│   │   ├── utils/          # Mock data (data.js)
│   │   └── styles/         # CSS files
│   └── package.json
│
└── backend/         # Node.js + Express server (Port 8000)
    ├── src/
    │   ├── app.js          # Express app setup
    │   ├── routes/         # Route handlers
    │   ├── controllers/    # Business logic
    │   ├── models/         # PostgreSQL/Prisma-backed models
    │   ├── middlewares/    # Auth middleware
    │   ├── config/         # Database connection
    │   └── utils/          # Helper functions
    └── package.json
```

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL running locally (for backend only)

### ⚡ Quick Start - Independent Apps

Both applications run completely independently. You can run just the frontend, just the backend, or both together.

#### Option 1: Run Frontend Only
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on: `http://localhost:5173` with mock blog data

#### Option 2: Run Backend Only  
```bash
cd backend
npm install
npm run dev
```
Backend runs on: `http://localhost:8000` with server-rendered HTML pages

#### Option 3: Run Both (Recommended for full experience)

**Terminal 1 - Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Terminal 2 - Backend:**
```bash
cd backend
npm install
npm run dev
```

## Environment Variables

Both `.env` files are already configured with defaults.

**frontend/.env** (Already configured)
```
VITE_APP_TITLE=Blogging Application
```

**backend/.env** (Update with your credentials)
```
PORT=8000
NODE_ENV=development
DATABASE_URL=postgresql://your_user:your_12345@localhost:5432/bloggio
SECRET=your_jwt_secret_here
AWS_REGION=ap-south-1
AWS_BUCKET_NAME=your-bucket-name
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
```

## Frontend Features
- **Independent React SPA** - Uses mock data, no backend dependency
- **Responsive Design** - Bootstrap 5 styling
- **Client-side Routing** - React Router for navigation
- **Pages:**
  - Home - Browse mock blogs
  - Blog Detail - View individual blog posts
  - Add Blog - Form for creating new blogs
  - Sign In / Sign Up - Authentication forms
  - User Home - User dashboard

## Backend Features  
- **Server-side Rendering** - EJS templates for HTML rendering
- **PostgreSQL Integration** - Prisma ORM for data persistence
- **JWT Authentication** - Secure user authentication
- **AWS S3 Integration** - File upload support
- **RESTful Routes** - /user, /blog, / endpoints

## Database Migration

The MongoDB to PostgreSQL migration guide is in `backend/MIGRATION.md`.

## Scripts

### Frontend
- `npm run dev` - Start dev server (Vite)
- `npm run build` - Build for production
- `npm run lint` - Run ESLint

### Backend
- `npm run dev` - Start dev server with nodemon (auto-reload)
- `npm start` - Start production server
- `npm run lint` - Run ESLint (if configured)

## Architecture Notes

✅ **Frontend**: React SPA with mock data - fully independent
✅ **Backend**: Node.js Express server with rendered HTML - fully independent
✅ **No API dependency**: Frontend doesn't call backend, backend doesn't serve frontend

Both applications can be deployed separately or together.

| Location  | Command          | Description            |
|-----------|------------------|------------------------|
| frontend  | `npm run dev`    | Start Vite dev server  |
| frontend  | `npm run build`  | Build for production   |
| backend   | `npm run dev`    | Start backend server   |

## License

MIT
