# RecipeShare — MERN Stack App

A full-stack recipe sharing platform built with MongoDB, Express, React, and Node.js using TypeScript throughout.

---

## Features

- **Authentication** — Register, login, logout with JWT (7-day tokens)
- **Recipe CRUD** — Create, read, update, delete recipes with rich text via CKEditor
- **Image Upload** — Upload cover images via Multer (max 5MB, stored server-side)
- **Social Feed** — Browse all recipes with pagination and search
- **Likes** — Toggle likes on any recipe
- **Comments** — Post and delete comments on recipes
- **Profiles** — View any user's profile and their recipes
- **Protected Routes** — Edit/create gated behind JWT auth

---

## Tech Stack

| Layer     | Technology                               |
|-----------|------------------------------------------|
| Frontend  | React 18, TypeScript, Vite               |
| UI        | Shadcn/ui, Tailwind CSS                  |
| Editor    | CKEditor 5 Classic                       |
| Routing   | React Router v6                          |
| Forms     | React Hook Form + Zod                    |
| HTTP      | Axios                                    |
| Backend   | Express, TypeScript, ts-node-dev         |
| Database  | MongoDB via Mongoose                     |
| Auth      | JWT + bcryptjs                           |
| Upload    | Multer (disk storage)                    |
| Toasts    | Sonner                                   |

---

## Project Structure

```
recipe-app/
├── server/
│   ├── src/
│   │   └── index.ts          # All models, routes, controllers
│   ├── uploads/              # Multer image storage
│   ├── package.json
│   └── tsconfig.json
│
└── client/
    ├── src/
    │   ├── components/
    │   │   ├── ui/           # Shadcn UI components
    │   │   ├── Navbar.tsx
    │   │   ├── RecipeCard.tsx
    │   │   ├── ImageUpload.tsx
    │   │   └── ProtectedRoute.tsx
    │   ├── context/
    │   │   └── AuthContext.tsx
    │   ├── lib/
    │   │   ├── api.ts        # Axios instance
    │   │   └── utils.ts
    │   ├── pages/
    │   │   ├── HomePage.tsx
    │   │   ├── LoginPage.tsx
    │   │   ├── RegisterPage.tsx
    │   │   ├── RecipeDetailPage.tsx
    │   │   ├── RecipeFormPage.tsx
    │   │   └── ProfilePage.tsx
    │   ├── types/
    │   │   └── index.ts
    │   ├── App.tsx
    │   └── main.tsx
    ├── package.json
    └── vite.config.ts
```

---

## Setup & Running

### Prerequisites

- Node.js 18+
- MongoDB running locally (or provide a connection string)

### 1. Install Dependencies

```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### 2. Configure Environment

```bash
cd server
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/recipeapp
JWT_SECRET=change_this_to_a_long_random_string
```

### 3. Run Development Servers

Open two terminals:

```bash
# Terminal 1 — Backend (port 5000)
cd server
npm run dev

# Terminal 2 — Frontend (port 5173)
cd client
npm run dev
```

Visit `http://localhost:5173`

---

## API Endpoints

### Auth
| Method | Endpoint           | Auth | Description        |
|--------|--------------------|------|--------------------|
| POST   | /api/auth/register | —    | Create account     |
| POST   | /api/auth/login    | —    | Login              |
| GET    | /api/auth/me       | ✓    | Get current user   |

### Recipes
| Method | Endpoint                          | Auth | Description              |
|--------|-----------------------------------|------|--------------------------|
| GET    | /api/recipes                      | opt  | List recipes (paginated) |
| GET    | /api/recipes/:id                  | opt  | Get single recipe        |
| POST   | /api/recipes                      | ✓    | Create recipe            |
| PUT    | /api/recipes/:id                  | ✓    | Update recipe (author)   |
| DELETE | /api/recipes/:id                  | ✓    | Delete recipe (author)   |
| POST   | /api/recipes/:id/like             | ✓    | Toggle like              |
| POST   | /api/recipes/:id/comments         | ✓    | Add comment              |
| DELETE | /api/recipes/:id/comments/:cId    | ✓    | Delete comment           |

### Users
| Method | Endpoint                  | Auth | Description        |
|--------|---------------------------|------|--------------------|
| GET    | /api/users/:userId/recipes | —   | User's recipes     |

### Upload
| Method | Endpoint    | Auth | Description       |
|--------|-------------|------|-------------------|
| POST   | /api/upload | ✓    | Upload image file |

---

## Query Parameters (GET /api/recipes)

| Param  | Type   | Description                    |
|--------|--------|--------------------------------|
| page   | number | Page number (default: 1)       |
| limit  | number | Items per page (default: 10)   |
| search | string | Search title and tags          |
| tag    | string | Filter by exact tag            |

---

## Notes

- Images are stored in `server/uploads/` and served at `/uploads/<filename>`
- JWT tokens expire after 7 days
- Only recipe authors can edit or delete their own recipes
- Comment authors and recipe authors can both delete comments
- CKEditor content is stored as HTML and rendered with `dangerouslySetInnerHTML` (safe for own content)
