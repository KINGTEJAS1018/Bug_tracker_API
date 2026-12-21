# Bug Tracker REST API — Architecture, Implementation & Walkthrough Guide

This document explains **how the Bug Tracker REST API works internally**, why it is structured the way it is, what edge cases are handled, and how to explain it clearly to an evaluator or interviewer.

---

## 1. Tech Stack & Strict Scope

The project strictly uses only the technologies and npm packages defined in the assignment specification:

| Layer | Technology / Package | Purpose |
| :--- | :--- | :--- |
| **Runtime & Framework** | Node.js, `express` | HTTP server, routing, middleware pipeline |
| **Database & ODM** | MongoDB, `mongoose` | Document schemas, references, population, queries |
| **Auth & Security** | `jsonwebtoken`, `bcryptjs` | Stateless JWT Bearer tokens, password hashing |
| **Validation & Config** | `express-validator`, `dotenv`, `cors` | Input validation, environment secrets, CORS policy |
| **API Docs & Dev** | `swagger-jsdoc`, `swagger-ui-express`, `nodemon` | Interactive OpenAPI 3.0 docs at `/api-docs`, live reload |

- **Total Endpoints:** **23** (**15 Core** + **8 Bonus**)
- **Roles:** `admin`, `developer`, `reporter` (default: `reporter`)

---

## 2. Folder Structure & Separation of Concerns

```text
Bug_tracker API/
├── config/
│   ├── db.js                  # Connects Mongoose to MongoDB via MONGO_URI
│   └── swagger.js             # OpenAPI 3.0 spec, schemas, Bearer auth & tag ordering
├── models/                    # Mongoose schemas & password pre-save hooks
│   ├── User.js
│   ├── Profile.js
│   ├── Project.js
│   ├── Tag.js
│   ├── Bug.js
│   └── Comment.js
├── middleware/                # Reusable cross-cutting request guards
│   ├── auth.js                # Verifies JWT Bearer token → sets req.user
│   ├── role.js                # authorizeRoles(...roles) factory → 403
│   ├── validate.js            # Converts express-validator failures → 400 errors array
│   └── error.js               # AppError + global errorHandler → { success: false, message }
├── routes/                    # Route definitions, validation rules & @swagger JSDoc
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── profileRoutes.js
│   ├── projectRoutes.js       # Projects (5 Core) + Project Members (3 Bonus)
│   ├── bugRoutes.js           # mergeParams: true for /api/projects/:id/bugs
│   ├── tagRoutes.js
│   └── commentRoutes.js       # mergeParams: true for /api/bugs/:bugId/comments
├── controllers/               # Pure business logic & RBAC/ownership rules
│   ├── authController.js
│   ├── userController.js
│   ├── profileController.js
│   ├── projectController.js
│   ├── bugController.js
│   ├── memberController.js
│   ├── tagController.js
│   └── commentController.js
├── app.js                     # Express middleware, Swagger UI, routers, 404 & errorHandler
├── server.js                  # Loads .env, connects DB, starts HTTP server on PORT
├── .env                       # Local secrets (git-ignored)
└── .env.example               # Placeholder template (committed)
```

---

## 3. System Architecture & Request Lifecycle

Every incoming HTTP request passes through a strict layered pipeline before reaching MongoDB:

```mermaid
flowchart TD
    Client["Client / Swagger UI (/api-docs)"] --> CORS["CORS Middleware (CLIENT_URL)"]
    CORS --> JSON["express.json() Body Parser"]
    JSON -->|Malformed JSON| Err["middleware/error.js (400/401/403/404/409/500)"]
    JSON --> Router["routes/*.js"]

    Router -->|"Public: /api/auth/*"| Val["middleware/validate.js (express-validator)"]
    Router -->|"Protected Routes"| Auth["middleware/auth.js (JWT Verify → req.user)"]

    Auth -->|Missing / Invalid JWT| Err
    Auth --> Role["middleware/role.js (authorizeRoles)"]
    Role -->|Wrong Role| Err
    Role --> Val

    Val -->|Validation Failed| Val400["400 { success: false, message, errors[] }"]
    Val --> Ctrl["controllers/*.js (Business Logic & Ownership/Field RBAC)"]

    Ctrl -->|AppError / Mongoose Error| Err
    Ctrl --> Model["models/*.js (Mongoose + .lean() / Plain DTO)"]
    Model <--> DB[("MongoDB Atlas")]

    Ctrl -->|Success| Ok["200 / 201 { success: true, data } or 204 Empty Body"]
```

### Why This Layered Flow Matters
1. **Routes** never contain database queries or role conditionals—they only declare middleware (`auth`, `authorizeRoles`, `express-validator` chains, `validate`) and map to a controller.
2. **Validation runs before controllers**, guaranteeing bad inputs fail early with `400` and field-level error arrays.
3. **Global error handling (`middleware/error.js`)** catches operational `AppError`s, malformed JSON, Mongoose `CastError`, `ValidationError`, JWT errors, and Mongo duplicate key errors (`11000` → `409`) in one consistent place.

---

## 4. Relational Data Modeling (MongoDB + Mongoose)

Even though MongoDB is a document database, the schema models **1:1**, **1:N**, and **M:N** relationships using `ObjectId` references (`ref`) and `.populate()`:

```mermaid
erDiagram
    USER ||--o| PROFILE : "One-to-One (unique user ref)"
    USER }o--o{ PROJECT : "Many-to-Many (Project.members[])"
    USER ||--o{ PROJECT : "creates (createdBy)"
    USER ||--o{ BUG : "reports (reportedBy)"
    USER ||--o{ BUG : "assigned (assignedTo, developer only)"
    USER ||--o{ COMMENT : "writes (author)"
    PROJECT ||--o{ BUG : "One-to-Many (Bug.project)"
    BUG }o--o{ TAG : "Many-to-Many (Bug.tags[])"
    BUG ||--o{ COMMENT : "One-to-Many (Comment.bug)"
```

### Model Highlights
- **`User`:** `email` is `unique` and `lowercase: true`. `password` has `select: false`, is hashed via `bcryptjs` (`genSalt(10)`) in a `pre('save')` hook, and is never returned in any response.
- **`Profile`:** `user` is `unique` (`One-to-One`). `GET /api/profile` auto-creates the profile document if the user hasn't opened it yet.
- **`Project`:** `members` stores an array of `User` `ObjectId`s (`Many-to-Many`). On `POST /api/projects`, the creator (`req.user._id`) is automatically included in `members`.
- **`Bug`:** Links to `Project`, `reportedBy` (`User`), optional `assignedTo` (`User` with `role === 'developer'`), and `tags` (`[Tag]`).
- **`Comment`:** Links to both `Bug` and `author` (`User`).

---

## 5. Authentication & Role-Based Access Control (RBAC)

```mermaid
sequenceDiagram
    actor U as User (Admin / Dev / Reporter)
    participant API as Auth & RBAC Pipeline
    participant DB as MongoDB

    U->>API: POST /api/auth/register or /login
    API->>DB: Hash/Compare password with bcryptjs
    DB-->>API: User document (password excluded)
    API-->>U: 201/200 { token (JWT), user }

    U->>API: Protected Request (Authorization: Bearer <token>)
    API->>API: auth.js verifies JWT → loads req.user (.lean())
    API->>API: role.js checks allowedRoles (403 if denied)
    API->>API: Controller checks project membership / ownership / PATCH fields
    API-->>U: 200/201/204 or 403/404
```

### Role Permission Matrix

| Resource / Action | Reporter | Developer | Admin |
| :--- | :---: | :---: | :---: |
| Register / Login / Own Profile / List Users | ✔ | ✔ | ✔ |
| Create / Update / Delete Project | ✘ | ✘ | ✔ |
| View Projects | Member only | Member only | ✔ All |
| Add / Remove Project Members *(Bonus)* | ✘ | ✘ | ✔ |
| Create Tag *(Bonus)* | ✘ | ✘ | ✔ |
| View Tags *(Bonus)* | ✔ | ✔ | ✔ |
| Report Bug (in member project) | ✔ | ✔ | ✔ |
| View Bugs (in member project) | ✔ | ✔ | ✔ |
| `PATCH` Bug: `title`, `description`, `priority` | Own bugs only | ✘ (`403`) | ✔ Any bug |
| `PATCH` Bug: `status` | ✘ (`403`) | Any project bug | ✔ Any bug |
| `PATCH` Bug: `assignedTo` *(developer only)* | ✘ (`403`) | ✘ (`403`) | ✔ Any bug |
| Delete Bug | ✘ | ✘ | ✔ |
| Add / View Comments *(Bonus)* | ✔ (member) | ✔ (member) | ✔ |
| Delete Comment *(Bonus)* | Own only | Own only | ✔ Any |

---

## 6. Key Implementation Details & Edge Cases Handled

1. **No Raw Mongoose Documents Returned:**
   - Read queries use `.lean()` and registration/login use a `formatUser()` mapper so responses are plain JSON objects with no Mongoose internals or `password` leaks.
2. **Strict `PATCH /api/projects/:id/bugs/:bugId` Field Enforcement:**
   - Instead of silently ignoring unauthorized fields, `bugController.js` inspects `Object.keys(req.body)` against the caller's role allowlist and returns **`403 Forbidden`** if any restricted field is present (or if a Reporter tries to edit someone else's bug).
3. **`assignedTo` Developer-Only Integrity:**
   - Before setting `assignedTo` on `POST` or `PATCH`, `validateDeveloperAssignee()` verifies the target user exists (`404`) and has `role === 'developer'` (`400` otherwise). Only `admin` can assign bugs (`403` for non-admins).
4. **Full Cascade Deletion (`DELETE /api/projects/:id` & `DELETE .../bugs/:bugId`):**
   - Deleting a project collects all its bug IDs, deletes all `Comment` documents referencing those bugs, deletes all `Bug` documents in the project, and then deletes the `Project`—preventing orphaned records.
5. **Safe Query Filtering & Empty Query Strings (`GET /api/projects/:id/bugs`):**
   - Supports `?status=&priority=&assignee=&tag=&search=&page=1&limit=10`.
   - `express-validator` uses `.optional({ values: 'falsy' })` so empty query params like `?status=&search=` do not fail validation.
   - `search` escapes RegExp metacharacters (`escapeRegex`) before running a case-insensitive `{ $regex, $options: 'i' }` match on `title`.
6. **Malformed JSON & Duplicate Key Handling (`middleware/error.js`):**
   - Broken JSON bodies (`entity.parse.failed`) return `400` instead of `500`.
   - MongoDB duplicate index errors (`err.code === 11000`) map automatically to `409 Conflict`.
7. **Swagger UI Exact Ordering (`config/swagger.js`):**
   - Normalizes Windows paths for `swagger-jsdoc` and explicitly orders `tags` and `apis` so `/api-docs` appears in the exact PDF sequence: **Auth → Users → Profile → Projects → Bugs → Project Members → Tags → Comments**.

---

## 7. How to Explain This Project to an Evaluator (Quick Script)

1. **30-Second Overview:**
   > "This is a role-based Bug Tracker REST API built with Node.js, Express, MongoDB, and Mongoose. It implements 23 endpoints—15 Core and 8 Bonus—covering JWT authentication, one-to-one user profiles, many-to-many project memberships and bug tags, filtered/paginated bug tracking, threaded comments, cascade deletion, and full OpenAPI 3.0 Swagger documentation at `/api-docs`."
2. **Walk Through the Code Layers:**
   - Open [server.js](file:///d:/Projects/Bug_tracker%20API/server.js) → [app.js](file:///d:/Projects/Bug_tracker%20API/app.js) to show clean startup, CORS via `.env`, Swagger mount, and global error handling.
   - Open [models/](file:///d:/Projects/Bug_tracker%20API/models/Bug.js) to point out `bcryptjs` hashing + `select: false` on `User` and relational `ObjectId` references across all 6 models.
   - Open [middleware/](file:///d:/Projects/Bug_tracker%20API/middleware/auth.js) to show reusable `auth`, `role`, `validate`, and `error` middleware.
   - Open [controllers/bugController.js](file:///d:/Projects/Bug_tracker%20API/controllers/bugController.js) and [controllers/projectController.js](file:///d:/Projects/Bug_tracker%20API/controllers/projectController.js) to highlight field-level `PATCH` RBAC (`403`), query filtering/pagination, and full cascade deletion (`204`).
3. **Live Demo:**
   - Follow [API_TESTING_EXAMPLES.md](file:///d:/Projects/Bug_tracker%20API/API_TESTING_EXAMPLES.md) in `http://localhost:5000/api-docs`.
