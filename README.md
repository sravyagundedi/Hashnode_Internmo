# Hashnode - Developer-First Blogging & Publishing Platform

A complete, production-quality, pure **MERN** (MongoDB, Express.js, React 18 with Vite, Node.js) developer-focused blogging and publishing platform.

Built with clean architecture, robust security, safe Markdown rendering with GFM and syntax-highlighted code blocks, live split-pane authoring, ownership-based authorization, responsive typography, and full dark mode support.

---

## 1. Project Overview

Hashnode is designed for software engineers, devops practitioners, and technical writers who want a fast, markdown-native platform to share code tutorials, architecture deep-dives, and engineering insights.

### Key Features
- **Developer-First Markdown Publishing**: Write articles with raw Markdown, tables, blockquotes, task lists, and syntax-highlighted fenced code blocks across languages (JavaScript, Python, Bash, Dockerfile, YAML, etc.).
- **Live Side-by-Side Editor**: Real-time markdown preview updating on every keystroke, complete with a formatting toolbar and mobile view switcher.
- **Strict Authorization & Ownership Controls**: Controller-enforced ownership checks preventing unauthorized edits or deletions.
- **Draft Protection**: Drafts are completely excluded from the public feed, tag pages, and author profile pages. Only the post author can view or edit their drafts.
- **Topic Exploration & Tag Aggregation**: Aggregated counts of published posts per tag, instant filtering by topic slug, and tag auto-suggestions.
- **Instant Search with Debouncing**: 300ms debounced search matching article titles in real time.
- **Author Dashboard**: Manage published posts and drafts with quick metrics, status badges, and deletion confirmation dialogs.
- **Profile & Profile Settings**: Author bios, avatars with live previews, and a 200-character counter.
- **Dark Mode**: Fully persisted dark and light theme toggle with modern CSS custom properties.
- **Zero-Config In-Memory Fallback**: Development server automatically spins up an in-memory database if an external MongoDB daemon is not detected, enabling immediate out-of-the-box local testing.

---

## 2. Tech Stack

- **Backend**:
  - Node.js (v18+ or v20+)
  - Express.js 4.x
  - MongoDB & Mongoose 8.x
  - JSON Web Tokens (JWT) for stateless bearer authentication (7-day expiry)
  - `bcryptjs` for salted password hashing (work factor 10)
  - `helmet` for HTTP security headers
  - `cors` with restricted origin validation
  - `express-rate-limit` for authentication brute-force protection
  - Custom NoSQL query injection sanitization
  - Centralized error and 404 middleware
- **Frontend**:
  - React 18 with Vite
  - React Router 6.x
  - React Context API (`AuthContext` + `useAuth` hook) for global authentication state
  - Axios with request and response interceptors (automatic Bearer token attachment and 401 handling)
  - `react-markdown` + `remark-gfm` + `react-syntax-highlighter` (Prism / VS Code Dark Plus theme)
  - `react-hot-toast` for notifications
  - `lucide-react` for developer icons
  - Pure Modern CSS (CSS custom properties, flexbox/grid, accessible typography)
- **Testing**:
  - Jest & Supertest
  - `mongodb-memory-server` for zero-dependency isolated database integration testing

---

## 3. Monorepo Folder Structure

```
Hashnode/
├── package.json              # Root scripts to orchestrate client and server
├── README.md                 # Project documentation and developer guide
│
├── server/
│   ├── config/
│   │   └── db.js             # Mongoose connection with fallback in-memory DB
│   ├── controllers/
│   │   ├── authController.js # Register, Login, GetMe
│   │   ├── postController.js # Post CRUD, slug generator, tag resolution, ownership checks
│   │   ├── tagController.js  # Tag aggregation with published post counts
│   │   └── userController.js # Public profile & profile settings update
│   ├── middleware/
│   │   ├── authMiddleware.js # protect (Bearer token) and optionalAuth
│   │   └── errorMiddleware.js# notFound and centralized errorHandler
│   ├── models/
│   │   ├── Post.js           # Post schema with auto-excerpt and slug
│   │   ├── Tag.js            # Tag schema with unique slug
│   │   └── User.js           # User schema with bcrypt pre-save hash
│   ├── routes/
│   │   ├── authRoutes.js     # /api/auth routes
│   │   ├── postRoutes.js     # /api/posts routes (mine registered before :slug)
│   │   ├── tagRoutes.js      # /api/tags routes
│   │   └── userRoutes.js     # /api/users routes
│   ├── tests/
│   │   ├── setup.js          # In-memory Mongo lifecycle setup
│   │   ├── auth.test.js      # Auth integration tests (validation, hash, tokens)
│   │   ├── post.test.js      # Post CRUD, slug, ownership, draft protection tests
│   │   └── tag_user.test.js  # Tag aggregation and user profile tests
│   ├── utils/
│   │   ├── generateToken.js  # JWT signing utility
│   │   └── slugify.js        # Slugification with collision suffix generator
│   ├── .env.example          # Server environment variable template
│   ├── package.json          # Backend dependencies and test scripts
│   ├── seed.js               # Database seeding script with realistic articles & code
│   └── server.js             # Express application entrypoint
│
└── client/
    ├── public/
    │   ├── favicon.svg       # Developer brand favicon
    │   └── _redirects        # Netlify SPA routing rewrite rule
    ├── src/
    │   ├── api/
    │   │   └── axios.js      # Axios instance with auth interceptors
    │   ├── components/
    │   │   ├── common/
    │   │   │   ├── AuthForm.jsx       # Reusable login / register form
    │   │   │   ├── ConfirmModal.jsx   # Deletion confirmation modal
    │   │   │   ├── EmptyState.jsx     # Visual empty state component
    │   │   │   ├── ErrorMessage.jsx   # Alert component with retry button
    │   │   │   └── LoadingSpinner.jsx # Animated spinner with full-page mode
    │   │   ├── editor/
    │   │   │   ├── MarkdownEditor.jsx # Toolbar & textarea for Markdown
    │   │   │   └── MarkdownPreview.jsx# GFM + Syntax highlighted renderer
    │   │   ├── layout/
    │   │   │   ├── Footer.jsx         # Footer component with links
    │   │   │   ├── Navbar.jsx         # Navigation, theme toggle, mobile drawer
    │   │   │   └── ProtectedRoute.jsx # Route guard preserving destination
    │   │   └── post/
    │   │       ├── PostCard.jsx       # Feed article card with reading time
    │   │       ├── PostList.jsx       # Article list with empty and loading states
    │   │       └── TagPill.jsx        # Clickable hashtag badge
    │   ├── context/
    │   │   └── AuthContext.jsx        # User state, token persistence, login/logout
    │   ├── hooks/
    │   │   └── useAuth.js             # AuthContext consumer hook
    │   ├── pages/
    │   │   ├── Dashboard.jsx          # Author dashboard with metrics & filters
    │   │   ├── Feed.jsx               # Main feed with debounced search
    │   │   ├── Login.jsx              # Sign-in page
    │   │   ├── NotFound.jsx           # 404 page
    │   │   ├── PostDetail.jsx         # Full article view with code highlighting
    │   │   ├── PostEditor.jsx         # Split-screen create & edit article editor
    │   │   ├── Profile.jsx            # Public author profile (published posts only)
    │   │   ├── ProfileSettings.jsx    # Name, bio (200 char counter), avatar editor
    │   │   ├── Register.jsx           # Account creation page
    │   │   ├── TagPage.jsx            # Articles for a specific tag
    │   │   └── TagsPage.jsx           # Grid of all tags with post counts
    │   ├── App.jsx                    # Routing configuration
    │   ├── index.css                  # Modern CSS theme system (Light/Dark)
    │   └── main.jsx                   # React root entrypoint
    ├── .env.example                   # Client environment variable template
    ├── index.html                     # HTML document shell
    ├── package.json                   # Client dependencies and Vite scripts
    ├── vercel.json                    # Vercel SPA routing rewrite rule
    └── vite.config.js                 # Vite build & dev server config
```

---

## 4. Prerequisites

- **Node.js**: `v18.0.0` or higher (verified on Node `v22.20.0`)
- **npm**: `v9.0.0` or higher
- **MongoDB** *(optional)*: Local daemon at `mongodb://localhost:27017` or MongoDB Atlas URI. If no external MongoDB daemon is running, the app automatically falls back to an in-memory database seamlessly.

---

## 5. Step-by-Step Local Setup

### Step 1: Clone the repository
```bash
git clone <repository-url>
cd Hashnode
```

### Step 2: Install dependencies
Install dependencies for both client and server:
```bash
npm run install:all
```
*(Or navigate to `/server` and `/client` individually and run `npm install`).*

### Step 3: Configure Environment Variables
Copy `.env.example` to `.env` in both `server/` and `client/`:

**Server (`server/.env`)**:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/hashnode
JWT_SECRET=supersecretjwtkey_replace_in_production_123456789
CLIENT_URL=http://localhost:5173
```

**Client (`client/.env`)**:
```env
VITE_API_URL=http://localhost:5000/api
```

### Step 4: Seed Demo Data
To populate the database with 3 demo authors, 8 tags, and 10 realistic articles (including code blocks and draft posts):
```bash
npm run seed
```
*(Or from `server/`: `npm run seed`)*

### Step 5: Start the Application
Run both applications concurrently:
```bash
# Terminal 1: Start Backend API (runs on http://localhost:5000)
npm run dev:server

# Terminal 2: Start Frontend Client (runs on http://localhost:5173)
npm run dev:client
```

Open your browser at **[http://localhost:5173](http://localhost:5173)** to explore Hashnode!

---

## 6. Demo Credentials

The database seed provides 3 pre-configured demo authors:

| Name | Email | Password | Role / Specialization |
| :--- | :--- | :--- | :--- |
| **Alex Rivera** | `alex@example.com` | `password123` | Full-stack Architect (Node.js & MongoDB) |
| **Sarah Chen** | `sarah@example.com` | `password123` | Senior DevOps & Cloud Engineer (Python & Docker) |
| **David Kim** | `david@example.com` | `password123` | Frontend Specialist (React & Performance) |

---

## 7. Environment Variables Reference

### Backend (`server/.env`)
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `5000` | Port for the Express HTTP server |
| `NODE_ENV` | No | `development` | Environment mode (`development`, `test`, `production`) |
| `MONGO_URI` | Yes | `mongodb://localhost:27017/hashnode` | Connection string for MongoDB database |
| `JWT_SECRET` | Yes | *Required in prod* | Secret key used to sign and verify JWT tokens |
| `CLIENT_URL` | No | `http://localhost:5173` | Frontend URL allowed by CORS |
| `USE_MEMORY_DB` | No | `false` | Set to `true` to force in-memory MongoDB |

### Frontend (`client/.env`)
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | Yes | `http://localhost:5000/api` | Base URL for backend REST API endpoints |

---

## 8. REST API Reference

All responses return standard JSON. Errors follow `{ message: string, stack?: string }`.

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Body / Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` | Register new user, returns user object + JWT token |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | Authenticate user, returns user object + JWT token |
| `GET` | `/api/auth/me` | Protected | Bearer token | Retrieve current authenticated user |

### Articles & Posts (`/api/posts`)
| Method | Endpoint | Access | Body / Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/posts` | Public | `?search=...&tag=...` | List published posts (newest first, supports title search & tag filter) |
| `GET` | `/api/posts/mine` | Protected | Bearer token | List all posts (published + drafts) owned by current user |
| `GET` | `/api/posts/id/:id` | Protected | Owner only | Fetch single post by Mongo ID for the editor |
| `GET` | `/api/posts/:slug` | Public / Author | None | Fetch single post by slug. **Drafts return 404 to non-authors** |
| `POST` | `/api/posts` | Protected | `{ title, content, tags, coverImage, status }` | Create new post. Auto-generates unique slug and resolves tags |
| `PUT` | `/api/posts/:id` | Protected | Owner only | Update post. Regenerates slug if title changed. Returns 403 for non-owners |
| `DELETE` | `/api/posts/:id` | Protected | Owner only | Permanently delete post. Returns 403 for non-owners |

### Tags (`/api/tags`)
| Method | Endpoint | Access | Body / Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/tags` | Public | None | Aggregates all tags with count of **published** posts |
| `GET` | `/api/tags/:slug/posts` | Public | `:slug` | Fetch tag details and published posts with this tag |

### Users (`/api/users`)
| Method | Endpoint | Access | Body / Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/users/:id` | Public | `:id` | Public profile (name, bio, avatarUrl, createdAt) + published posts only |
| `PUT` | `/api/users/me` | Protected | `{ name, bio, avatarUrl }` | Update current user's profile information |

### Health Check (`/api/health`)
| Method | Endpoint | Access | Body / Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | None | Returns `{ status: "ok", timestamp: ... }` |

---

## 9. Automated Testing & Verification

The backend test suite is powered by **Jest + Supertest + mongodb-memory-server**.

To run all backend integration tests:
```bash
npm test
```
*(Or `npm --prefix server test`)*

### Tested Scenarios:
1. **User Registration & Validation**:
   - Proper creation of users with trimmed strings and lowercased email.
   - Rejection of invalid email formats, short passwords (< 6 chars), and duplicates.
   - Verification that passwords stored in the database are hashed with bcrypt (never plain text).
2. **Authentication & Token Handling**:
   - Successful login returning JWT tokens.
   - Rejection of incorrect passwords and non-existent users.
   - Rejection of missing, malformed, and expired JWT tokens with `401 Unauthorized`.
3. **Post CRUD & Slug Mechanics**:
   - Creation of published and draft posts with auto-excerpt generation.
   - Collision-free slug generation with random hexadecimal suffix on collision.
   - Slug regeneration only when title changes.
4. **Ownership Enforcement**:
   - 403 Forbidden returned when user B attempts to edit user A's post.
   - 403 Forbidden returned when user B attempts to delete user A's post.
   - 403 Forbidden returned when user B attempts to fetch user A's draft by ID in the editor.
5. **Draft Isolation (Zero Leakage)**:
   - Drafts are excluded from the public feed (`GET /api/posts`).
   - Drafts are excluded from tag pages (`GET /api/tags/:slug/posts`).
   - Drafts are excluded from public author profiles (`GET /api/users/:id`).
   - Drafts return 404 to unauthenticated guests and other logged-in users via `GET /api/posts/:slug`.
6. **Search & Tag Filtering**:
   - Case-insensitive search on article titles.
   - Filtering by tag slug.

---

## 10. Production Deployment Guide

### A. Database: MongoDB Atlas (M0 Free Tier)
1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create an **M0 Free Cluster**.
3. In **Database Access**, create a database user and password.
4. In **Network Access**, add `0.0.0.0/0` (Allow access from anywhere).
5. Copy your connection string into `MONGO_URI`.

### B. Backend: Render / Railway
1. Push your repository to GitHub.
2. In **Render** or **Railway**, create a new **Web Service**.
3. Set the Root Directory to `server`.
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Add Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGO_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-32-char-secret>`
   - `CLIENT_URL=https://your-app.vercel.app`

### C. Frontend: Vercel / Netlify
1. Create a new project pointing to your GitHub repository.
2. Set Root Directory to `client`.
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Add Environment Variable:
   - `VITE_API_URL=https://your-backend.onrender.com/api`
6. Deploy! Routing rules (`vercel.json` and `public/_redirects`) ensure client-side routing works smoothly.

---

## 11. Security Checklist Implemented

- [x] Passwords hashed with bcrypt (salt rounds = 10, select: false).
- [x] JWT expiration set to 7 days; expired tokens cleanly rejected with 401.
- [x] Direct ownership validation in controllers (`403 Forbidden` on unauthorized mutation).
- [x] Zero leakage of unpublished drafts across all public endpoints.
- [x] Strict CORS origin validation.
- [x] Helmet security headers active.
- [x] Rate limiting configured on authentication routes (100 req/15min).
- [x] NoSQL query injection sanitization on `req.body`, `req.query`, and `req.params`.
- [x] Safe Markdown rendering without raw HTML parsing.
