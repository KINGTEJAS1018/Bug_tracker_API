# Bug Tracker REST API

A backend REST API for tracking projects, bugs, tags, and comments with **JWT authentication**, **role-based access control (RBAC)**, **request validation**, **relational Mongoose data modeling**, and **interactive Swagger UI documentation**.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express.js
- **Database & ODM:** MongoDB, Mongoose
- **Authentication & Security:** JSON Web Token (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Validation:** `express-validator`
- **API Documentation:** `swagger-jsdoc`, `swagger-ui-express`
- **Development:** `nodemon`

---

## Key Features

- **Stateless JWT Authentication:** Self-selected role registration (`admin`, `developer`, `reporter`; default `reporter`), `bcryptjs` password hashing, and reusable Bearer token middleware.
- **Relational Data Modeling in MongoDB:**
  - `User` ↔ `Profile` (**One-to-One**, auto-created on first fetch)
  - `Project` ↔ `User` (`members`) (**Many-to-Many**)
  - `Project` → `Bug` (**One-to-Many**, with full cascade delete of bugs and comments)
  - `Bug` ↔ `Tag` (**Many-to-Many**)
  - `Bug` → `Comment` (**One-to-Many**)
- **Granular RBAC & Field-Level Permissions:**
  - Route-level role guards (`authorizeRoles`)
  - Project membership checks for non-admins
  - Field-level `PATCH` enforcement on bugs (`403` if a role updates a restricted field or non-owned bug)
  - Developer-only validation on bug `assignedTo`
- **Filtering, Search & Pagination:** Filter bugs by `status`, `priority`, `assignee`, `tag`, case-insensitive partial `search` on `title`, and `page`/`limit` pagination.
- **Consistent API Responses:** `{ success: true, data }` on success, `{ success: false, message }` on error (`errors` array on `400`), `204` empty body on `DELETE`, and no raw Mongoose documents or `password` fields returned.
- **Interactive Swagger UI:** Full OpenAPI 3.0 documentation with Bearer JWT testing at `/api-docs`.

---

## Project Structure

```text
Bug_tracker API/
├── config/
│   ├── db.js                  # MongoDB connection
│   └── swagger.js             # OpenAPI 3.0 & Swagger UI config
├── controllers/               # Resource business logic
│   ├── authController.js
│   ├── userController.js
│   ├── profileController.js
│   ├── projectController.js
│   ├── bugController.js
│   ├── memberController.js
│   ├── tagController.js
│   └── commentController.js
├── middleware/                # Reusable middleware
│   ├── auth.js                # JWT verification
│   ├── role.js                # Role authorization
│   ├── validate.js            # express-validator formatter (400)
│   └── error.js               # Global error handler
├── models/                    # Mongoose schemas
│   ├── User.js
│   ├── Profile.js
│   ├── Project.js
│   ├── Tag.js
│   ├── Bug.js
│   └── Comment.js
├── routes/                    # Express routers + Swagger JSDoc
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── profileRoutes.js
│   ├── projectRoutes.js
│   ├── bugRoutes.js
│   ├── tagRoutes.js
│   └── commentRoutes.js
├── .env.example               # Environment variable template
├── app.js                     # Express setup, CORS, Swagger UI, routes & error handler
├── server.js                  # Entry point (dotenv, DB connect, listen)
└── package.json
```

---

## Getting Started

### 1. Clone & Install
```bash
git clone https://github.com/KINGTEJAS1018/Bug_tracker_API.git
cd Bug_tracker_API
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/bug-tracker?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 3. Run in Development
```bash
npm run dev
```

- API Base URL: `http://localhost:5000`
- Swagger UI Docs: **`http://localhost:5000/api-docs`**

---

## Roles & Permissions

| Resource / Action | Reporter | Developer | Admin |
| :--- | :---: | :---: | :---: |
| Register / Login / Own Profile / List Users | ✔ | ✔ | ✔ |
| Create / Update / Delete Project | ✘ | ✘ | ✔ |
| View Projects | Member only | Member only | ✔ All |
| Add / Remove Project Members *(Bonus)* | ✘ | ✘ | ✔ |
| Report / View Bugs (in member project) | ✔ | ✔ | ✔ |
| Update Bug `title`, `description`, `priority` | Own bugs only | ✘ | ✔ |
| Update Bug `status` | ✘ | Any project bug | ✔ |
| Assign Bug (`assignedTo` — developer only) | ✘ | ✘ | ✔ |
| Delete Bug | ✘ | ✘ | ✔ |
| Create Tag *(Bonus)* | ✘ | ✘ | ✔ |
| View Tags *(Bonus)* | ✔ | ✔ | ✔ |
| Add / View Comments *(Bonus)* | ✔ | ✔ | ✔ |
| Delete Comment *(Bonus)* | Own only | Own only | ✔ Any |

---

## API Endpoints (23 Total)

### Core Endpoints (15)

| Group | Method | Endpoint | Access |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public |
| **Auth** | `POST` | `/api/auth/login` | Public |
| **Users** | `GET` | `/api/users` | Protected |
| **Profile** | `GET` | `/api/profile` | Protected |
| **Profile** | `PATCH` | `/api/profile` | Protected |
| **Projects** | `POST` | `/api/projects` | Protected (Admin) |
| **Projects** | `GET` | `/api/projects` | Protected (Admin: all, Others: member) |
| **Projects** | `GET` | `/api/projects/:id` | Protected (Member / Admin) |
| **Projects** | `PATCH` | `/api/projects/:id` | Protected (Admin) |
| **Projects** | `DELETE` | `/api/projects/:id` | Protected (Admin, full cascade) |
| **Bugs** | `POST` | `/api/projects/:id/bugs` | Protected (Member / Admin) |
| **Bugs** | `GET` | `/api/projects/:id/bugs` | Protected (Member / Admin; filter & paginate) |
| **Bugs** | `GET` | `/api/projects/:id/bugs/:bugId` | Protected (Member / Admin) |
| **Bugs** | `PATCH` | `/api/projects/:id/bugs/:bugId` | Protected (Field-level RBAC) |
| **Bugs** | `DELETE` | `/api/projects/:id/bugs/:bugId` | Protected (Admin) |

### Bonus Endpoints (8)

| Group | Method | Endpoint | Access |
| :--- | :--- | :--- | :--- |
| **Project Members** | `POST` | `/api/projects/:id/members` | Protected (Admin) |
| **Project Members** | `GET` | `/api/projects/:id/members` | Protected (Member / Admin) |
| **Project Members** | `DELETE` | `/api/projects/:id/members/:userId` | Protected (Admin) |
| **Tags** | `POST` | `/api/tags` | Protected (Admin) |
| **Tags** | `GET` | `/api/tags` | Protected |
| **Comments** | `POST` | `/api/bugs/:bugId/comments` | Protected (Member / Admin) |
| **Comments** | `GET` | `/api/bugs/:bugId/comments` | Protected (Member / Admin) |
| **Comments** | `DELETE` | `/api/bugs/:bugId/comments/:commentId` | Protected (Own / Admin) |

---

## HTTP Status Codes

| Code | Meaning |
| :--- | :--- |
| `200` | `GET` or `PATCH` succeeded |
| `201` | `POST` succeeded — resource created |
| `204` | `DELETE` succeeded — no response body |
| `400` | Validation failed (returns field-level `errors` array) or malformed request |
| `401` | Missing or invalid JWT token |
| `403` | Authenticated, but not authorized (wrong role, non-member, or restricted field) |
| `404` | Resource not found |
| `409` | Conflict (e.g., duplicate email, project name, tag name, or project member) |

---

## Additional Documentation

- **Architecture, Diagrams & Implementation Walkthrough:** [ARCHITECTURE_AND_EXPLANATION.md](./ARCHITECTURE_AND_EXPLANATION.md)
- **Manual Testing & Evaluator Demo Guide:** [API_TESTING_EXAMPLES.md](./API_TESTING_EXAMPLES.md)
