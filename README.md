# Hashnode - Developer-First Real-Time Publishing Platform

A complete, production-ready, pure **MERN** (MongoDB, Express.js, React 18 with Vite, Node.js) developer-focused blogging and publishing platform with **full real-time capabilities** powered by **Socket.IO**.

Built with clean architecture, robust security, safe Markdown rendering with GFM and syntax-highlighted code blocks, live split-pane authoring, real-time discussions, live reader presence tracking, real-time reactions and notifications, direct image uploads with Multer, and dark/light themes.

---

## 1. Project Overview

Hashnode is designed for software engineers, devops practitioners, and technical writers who want a fast, markdown-native platform to share code tutorials, architecture deep-dives, and engineering insights in real time.

### Key Real-Time Features
- **Developer Lounge (Live Community Chat)**: Dedicated real-time communication channel (`/lounge`) with active online developer tracking, instant message broadcasting, code snippet sharing with language selection & syntax highlighting, and live typing indicators.
- **Live Platform Pulse (Real-Time Activity Ticker)**: Real-time global activity stream on the Feed displaying developer milestones (registrations, new articles, likes, comments, and bookmarks) in real time.
- **Real-Time Active Readers Presence**: Live pulsating indicator on articles showing the exact count of developers currently reading the post in real time.
- **Real-Time Discussions & Comments**: Live comment threads where new comments and deletions update instantly across all readers without refreshing the page.
- **Real-Time Reactions (Likes)**: Instant live like count updates broadcasted via WebSockets when any reader reacts to an article.
- **Real-Time Author Notifications**: Authors receive instant live notifications and toasts when someone likes or comments on their articles, complete with unread badge counters.
- **Zero Mock Data on Startup**: Fresh, pure database out-of-the-box with zero hardcoded sample posts; `npm run seed` is available exclusively for intentional manual CLI seeding.
- **Direct Image & Asset Uploads**: Built-in multipart image upload API using Multer for cover images and profile avatars.
- **Developer-First Markdown Publishing**: Write articles with raw Markdown, tables, blockquotes, task lists, and syntax-highlighted fenced code blocks across languages (JavaScript, Python, Bash, Dockerfile, YAML, etc.).
- **Live Side-by-Side Editor**: Real-time markdown preview updating on every keystroke, complete with a formatting toolbar and mobile view switcher.
- **Strict Authorization & Ownership Controls**: Controller-enforced ownership checks preventing unauthorized edits or deletions (`403 Forbidden`).
- **Draft Protection**: Drafts are completely excluded from the public feed, tag pages, and author profile pages. Only the post author can view or edit their drafts.
- **Topic Exploration & Tag Aggregation**: Aggregated counts of published posts per tag, instant filtering by topic slug, and tag auto-suggestions.
- **Instant Search with Debouncing**: 300ms debounced search matching article titles in real time.
- **Author Dashboard**: Manage published posts and drafts with quick metrics, status badges, and deletion confirmation dialogs.
- **Profile & Profile Settings**: Author bios, avatars with live previews, and a 200-character counter.
- **Dark Mode**: Fully persisted dark and light theme toggle with modern CSS custom properties.

---

## 2. Tech Stack

- **Backend**:
  - Node.js (v18+ or v20+)
  - Express.js 4.x
  - **Socket.IO** (v4.x) for bidirectional real-time event broadcasting
  - **Multer** for multipart image uploads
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
  - **Socket.IO Client** for real-time WebSockets
  - React Context API (`AuthContext` + `SocketContext`)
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
│   │   ├── authController.js         # Register, Login, GetMe
│   │   ├── commentController.js      # Real-time comments CRUD and broadcasts
│   │   ├── notificationController.js # Real-time user notifications
│   │   ├── postController.js         # Post CRUD, slug generator, tag resolution, likes
│   │   ├── tagController.js          # Tag aggregation with published post counts
│   │   └── userController.js         # Public profile & profile settings update
│   ├── middleware/
│   │   ├── authMiddleware.js # protect (Bearer token) and optionalAuth
│   │   └── errorMiddleware.js# notFound and centralized errorHandler
│   ├── models/
│   │   ├── Comment.js        # Post discussion comments
│   │   ├── Notification.js   # Author notifications (likes, comments)
│   │   ├── Post.js           # Post schema with likes, auto-excerpt and slug
│   │   ├── Tag.js            # Tag schema with unique slug
│   │   └── User.js           # User schema with bcrypt pre-save hash
│   ├── routes/
│   │   ├── authRoutes.js     # /api/auth routes
│   │   ├── commentRoutes.js  # /api/posts/:postId/comments routes
│   │   ├── notificationRoutes.js # /api/notifications routes
│   │   ├── postRoutes.js     # /api/posts routes (mine registered before :slug)
│   │   ├── tagRoutes.js      # /api/tags routes
│   │   ├── uploadRoutes.js   # /api/upload multipart image uploads
│   │   └── userRoutes.js     # /api/users routes
│   ├── tests/
│   │   ├── setup.js          # In-memory Mongo lifecycle setup
│   │   ├── auth.test.js      # Auth integration tests (validation, hash, tokens)
│   │   ├── comments_notifications.test.js # Realtime comments, likes & notifications
│   │   ├── post.test.js      # Post CRUD, slug, ownership, draft protection tests
│   │   └── tag_user.test.js  # Tag aggregation and user profile tests
│   ├── utils/
│   │   ├── generateToken.js  # JWT signing utility
│   │   └── slugify.js        # Slugification with collision suffix generator
│   ├── uploads/              # Local storage for uploaded image files
│   ├── .env.example          # Server environment variable template
│   ├── package.json          # Backend dependencies and test scripts
│   ├── seed.js               # Database seeding script with realistic articles & code
│   └── server.js             # Express + Socket.IO application entrypoint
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
    │   │   │   ├── Navbar.jsx         # Navigation, notifications bell, theme toggle
    │   │   │   └── ProtectedRoute.jsx # Route guard preserving destination
    │   │   └── post/
    │   │       ├── CommentSection.jsx # Real-time discussion thread
    │   │       ├── PostCard.jsx       # Feed article card with likes & reading time
    │   │       ├── PostList.jsx       # Article list with empty and loading states
    │   │       └── TagPill.jsx        # Clickable hashtag badge
    │   ├── context/
    │   │   ├── AuthContext.jsx        # User state, token persistence, login/logout
    │   │   └── SocketContext.jsx      # Real-time WebSocket connection & notifications
    │   ├── hooks/
    │   │   ├── useAuth.js             # AuthContext consumer hook
    │   │   └── useSocket.js           # SocketContext consumer hook
    │   ├── pages/
    │   │   ├── Dashboard.jsx          # Author dashboard with metrics & filters
    │   │   ├── Feed.jsx               # Main feed with debounced search
    │   │   ├── Login.jsx              # Sign-in page
    │   │   ├── NotFound.jsx           # 404 page
    │   │   ├── PostDetail.jsx         # Full article view with live readers & comments
    │   │   ├── PostEditor.jsx         # Split-screen create & edit article editor with upload
    │   │   ├── Profile.jsx            # Public author profile (published posts only)
    │   │   ├── ProfileSettings.jsx    # Name, bio (200 char counter), avatar upload
    │   │   ├── Register.jsx           # Account creation page
    │   │   ├── TagPage.jsx            # Articles for a specific tag
    │   │   └── TagsPage.jsx           # Grid of all tags with post counts
    │   ├── App.jsx                    # Routing configuration
    │   ├── index.css                  # Modern CSS theme system (Light/Dark)
    │   └── main.jsx                   # React root entrypoint with SocketProvider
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

### Step 1: Install dependencies
Install dependencies for both client and server:
```bash
npm run install:all
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env` in both `server/` and `client/`:

**Server (`server/.env`)**:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/hashnode
JWT_SECRET=supersecretjwtkey_replace_in_production_123456789
CLIENT_URL=http://localhost:5174
```

**Client (`client/.env`)**:
Leave `VITE_API_URL` unset when deploying as a single link or using the Vite dev proxy (the client defaults to relative `/api` and same-origin Socket.IO):
```env
# Only needed if frontend and backend are hosted on separate domains:
# VITE_API_URL=https://your-backend.onrender.com/api
# VITE_SOCKET_URL=https://your-backend.onrender.com
```

### Step 3: Seed Initial Data
```bash
npm run seed
```

### Step 4: Start the Application
**Development Mode (Hot Reload):**
```bash
# Terminal 1: Start Backend API + Socket.IO Server (runs on http://localhost:5000)
npm run dev:server

# Terminal 2: Start Frontend Client with API/Socket proxy (runs on http://localhost:5174)
npm run dev:client
```

**Single-Link Mode (Full-Stack served at one URL — `http://localhost:5000`):**
```bash
npm run preview:single
```
Open your browser at **[http://localhost:5000](http://localhost:5000)**!

---

## 5.1 Single-Link Cloud Deployment (Render, Railway, Fly.io, Docker)

Because Express serves the built React SPA (`client/dist`), `/api/*`, `/uploads/*`, and `/socket.io/*` from the **same origin**, the entire MERN + Socket.IO platform deploys at **one single URL** with zero CORS configuration required:

- **Option A — Render (One-Click Blueprint using `render.yaml`)**:
  1. Connect your repository in Render (**New -> Blueprint**), which reads `render.yaml` (`buildCommand: npm run build`, `startCommand: npm start`).
  2. Set `MONGO_URI` (e.g., MongoDB Atlas connection string); `JWT_SECRET` is auto-generated.
  3. Deploy — your entire frontend, REST API, and real-time WebSockets run on one URL (`https://hashnode-platform.onrender.com`).

- **Option B — Railway / VPS / Any Node Host**:
  - Build command: `npm run build`
  - Start command: `npm start`
  - Environment variables: `NODE_ENV=production`, `MONGO_URI=<atlas-uri>`, `JWT_SECRET=<secret>`

- **Option C — Docker (`Dockerfile`)**:
  ```bash
  docker build -t hashnode-app .
  docker run -p 5000:5000 -e MONGO_URI="<your-mongo-uri>" -e JWT_SECRET="<your-secret>" hashnode-app
  ```

---

## 6. REST API Reference

All responses return standard JSON. Errors follow `{ message: string, stack?: string }`.

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register new user, returns user object + JWT token |
| `POST` | `/api/auth/login` | Public | Authenticate user, returns user object + JWT token |
| `GET` | `/api/auth/me` | Protected | Retrieve current authenticated user |

### Articles & Posts (`/api/posts`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts` | Public | List published posts (supports `?search=`, `?tag=`, `?page=`, `?limit=`) |
| `GET` | `/api/posts/mine` | Protected | List all posts (published + drafts) owned by current user |
| `GET` | `/api/posts/id/:id` | Protected | Fetch single post by ID for editor (owner only) |
| `GET` | `/api/posts/:slug` | Public / Author | Fetch single post by slug (**drafts return 404 to non-authors**) |
| `POST` | `/api/posts` | Protected | Create new post with auto-slug and tags |
| `PUT` | `/api/posts/:id` | Protected | Update post (**403 for non-owners**) |
| `DELETE` | `/api/posts/:id` | Protected | Permanently delete post (**403 for non-owners**) |
| `POST` | `/api/posts/:id/like` | Protected | Toggle reaction/like on a post (broadcasts real-time event) |

### Real-Time Discussions (`/api/posts/:postId/comments`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts/:postId/comments` | Public | List comments for an article |
| `POST` | `/api/posts/:postId/comments` | Protected | Add comment (broadcasts `comment:new` and notifies author) |
| `DELETE` | `/api/comments/:id` | Protected | Delete comment (owner or post author only) |

### Real-Time Notifications (`/api/notifications`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Protected | Get user's notifications and unread count |
| `PUT` | `/api/notifications/:id/read` | Protected | Mark a notification as read |
| `PUT` | `/api/notifications/read-all` | Protected | Mark all notifications as read |

### File Uploads (`/api/upload`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/upload` | Protected | Upload image file (jpeg, png, webp, gif). Returns `{ url: '/uploads/...' }` |

---

## 7. Real-Time Socket.IO Events

| Event Name | Direction | Payload | Description |
| :--- | :--- | :--- | :--- |
| `user:join` | Client -> Server | `userId` | Joins private user room for personal notifications |
| `post:join` | Client -> Server | `postId` | Joins article room and registers active reader presence |
| `post:leave` | Client -> Server | `postId` | Leaves article room and decrements reader count |
| `readers:count` | Server -> Room | `{ postId, count }` | Broadcasts live reader count to all viewers of the post |
| `post:liked` | Server -> Room | `{ postId, likesCount, userId, hasLiked }` | Broadcasts real-time like count update |
| `comment:new` | Server -> Room | `populatedComment` | Broadcasts new comment to all active readers |
| `comment:deleted` | Server -> Room | `{ commentId }` | Broadcasts removed comment to all active readers |
| `notification:new` | Server -> User | `populatedNotification` | Delivers real-time toast and updates notification counter |

---

## 8. Automated Testing

Run the full integration test suite (42 tests across 4 test suites):
```bash
npm test
```
All tests run with zero external dependencies using in-memory MongoDB.

Live Host URL: https://hashnode-internmo-drzi.onrender.com/
