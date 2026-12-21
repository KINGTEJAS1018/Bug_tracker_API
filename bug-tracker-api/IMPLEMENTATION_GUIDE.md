# Bug Tracker REST API — Step-by-Step Implementation Guide

This guide walks you through building the **Bug Tracker REST API** strictly within the scope of the assignment specification. It uses **only** the packages listed in the spec—no extra third-party libraries.

---

## Scope & Strict Package List

### Runtime & Database
- **Node.js** & **MongoDB**

### Allowed npm Packages (Only These)
- **Production dependencies:**
  - `express`
  - `mongoose`
  - `jsonwebtoken`
  - `bcryptjs`
  - `dotenv`
  - `cors`
  - `express-validator`
  - `swagger-jsdoc`
  - `swagger-ui-express`
- **Development dependency:**
  - `nodemon`

> Do **not** install extra packages (such as `helmet`, `morgan`, `express-async-handler`, `joi`, etc.). Use standard JavaScript `try/catch` blocks, `next(err)` error forwarding, and Node.js/Express built-ins.

---

## Target Project Structure

```text
bug-tracker-api/
├── config/
│   ├── db.js              # MongoDB connection via Mongoose
│   └── swagger.js         # swagger-jsdoc configuration (OpenAPI 3.0 + Bearer auth)
├── controllers/           # Business logic per resource (no raw Mongoose docs returned)
│   ├── authController.js
│   ├── userController.js
│   ├── profileController.js
│   ├── projectController.js
│   ├── bugController.js
│   ├── memberController.js    # Bonus
│   ├── tagController.js       # Bonus
│   └── commentController.js   # Bonus
├── middleware/
│   ├── auth.js            # JWT verification middleware
│   ├── role.js            # Reusable role-check middleware
│   ├── validate.js        # express-validator result handler (400)
│   └── error.js           # Global error handler middleware
├── models/                # Mongoose schemas
│   ├── User.js
│   ├── Profile.js
│   ├── Project.js
│   ├── Tag.js
│   ├── Bug.js
│   └── Comment.js
├── routes/                # Express routers
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── profileRoutes.js
│   ├── projectRoutes.js
│   ├── bugRoutes.js
│   ├── tagRoutes.js       # Bonus
│   └── commentRoutes.js   # Bonus
├── .env                   # Local secrets (never commit)
├── .env.example           # Placeholder env vars (commit this)
├── .gitignore
├── app.js                 # Express app setup, middleware & routes
├── server.js              # Entry point: load env, connect DB, listen
└── package.json
```

---

## Step 1: Initialize the Project & Install Dependencies

1. Create the folder structure and initialize `package.json`:
   ```bash
   mkdir bug-tracker-api
   cd bug-tracker-api
   npm init -y
   ```
2. Install only the required packages:
   ```bash
   npm install express mongoose jsonwebtoken bcryptjs dotenv cors express-validator swagger-jsdoc swagger-ui-express
   npm install --save-dev nodemon
   ```
3. Configure `package.json` scripts so the app starts with `npm run dev`:
   ```json
   {
     "scripts": {
       "start": "node server.js",
       "dev": "nodemon server.js"
     }
   }
   ```
4. Create `.gitignore`:
   ```gitignore
   node_modules/
   .env
   ```
5. Create `.env.example` (commit this) and `.env` (never commit this):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/bug-tracker
   JWT_SECRET=replace_with_a_strong_secret_key
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```

---

## Step 2: Configure Database Connection (`config/db.js`)

Create `config/db.js` to connect to MongoDB using `mongoose`:

```js
const mongoose = require('mongoose');

const connectDB = async () => {
  const conn = await mongoose.connect(process.env.MONGO_URI);
  console.log(`MongoDB connected: ${conn.connection.host}`);
};

module.exports = connectDB;
```

---

## Step 3: Build All 6 Mongoose Data Models (`models/`)

Create each model matching the exact fields, types, enums, defaults, and references from the specification.

### 3.1 `models/User.js`
- Relationships: `One-to-One → Profile` | `One-to-Many → Bug, Comment`
- Fields:
  - `name`: `String`, required, trim
  - `email`: `String`, required, unique, lowercase, trim
  - `password`: `String`, required, `select: false` (bcrypt hashed before saving; never returned in responses)
  - `role`: `String`, required, enum `['admin', 'developer', 'reporter']`, default `'reporter'`
  - `createdAt`: auto timestamp (`timestamps: { createdAt: true, updatedAt: false }`)
- Add a pre-save hook using `bcryptjs` to hash `password` only when modified (`this.isModified('password')`), and an instance method `comparePassword(candidatePassword)` using `bcrypt.compare`.

### 3.2 `models/Profile.js`
- Relationship: `One-to-One → User`
- Fields:
  - `user`: `ObjectId`, ref `'User'`, required, unique
  - `bio`: `String`, default `''`
  - `avatar`: `String`, default `''`
  - `github`: `String`, default `''`
  - `updatedAt`: auto timestamp (`timestamps: { createdAt: false, updatedAt: true }`)

### 3.3 `models/Project.js`
- Relationships: `Many-to-Many ↔ User (members)` | `One-to-Many → Bug`
- Fields:
  - `name`: `String`, required, unique, trim
  - `description`: `String`, default `''`
  - `createdBy`: `ObjectId`, ref `'User'`, required
  - `members`: `[{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]`
  - `createdAt`: auto timestamp (`timestamps: { createdAt: true, updatedAt: false }`)

### 3.4 `models/Tag.js`
- Relationship: `Many-to-Many ↔ Bug`
- Fields:
  - `name`: `String`, required, unique, trim (e.g., `"UI"`, `"Auth"`, `"Critical"`)
  - `color`: `String`, default `'#64748b'` (hex color code e.g. `#ef4444`)

### 3.5 `models/Bug.js`
- Relationships: `Many-to-Many ↔ Tag` | `One-to-Many → Comment`
- Fields:
  - `title`: `String`, required, trim
  - `description`: `String`, default `''`
  - `status`: `String`, required, enum `['open', 'in-progress', 'resolved', 'closed']`, default `'open'`
  - `priority`: `String`, required, enum `['low', 'medium', 'high', 'critical']`, default `'medium'`
  - `project`: `ObjectId`, ref `'Project'`, required
  - `reportedBy`: `ObjectId`, ref `'User'`, required
  - `assignedTo`: `ObjectId`, ref `'User'`, default `null` (must be a user with role `'developer'`)
  - `tags`: `[{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }]`
  - `createdAt`: auto timestamp (`timestamps: { createdAt: true, updatedAt: false }`)

### 3.6 `models/Comment.js`
- Relationships: `Many-to-One → Bug` | `Many-to-One → User`
- Fields:
  - `content`: `String`, required, trim
  - `bug`: `ObjectId`, ref `'Bug'`, required
  - `author`: `ObjectId`, ref `'User'`, required
  - `createdAt`: auto timestamp (`timestamps: { createdAt: true, updatedAt: false }`)

---

## Step 4: Implement Core Middleware (`middleware/`)

### 4.1 Custom Error Helper & Global Error Handler (`middleware/error.js`)
Keep error responses consistent: `{ success: false, message: "..." }` (and `errors: [...]` for validation failures).

Handle these error cases cleanly in `errorHandler(err, req, res, next)`:
1. Explicit `err.statusCode` (from custom error helper `createError(statusCode, message)` or `throw` inside controllers).
2. Mongoose `CastError` (invalid ObjectId) → `400` or `404` (`Resource not found`).
3. Mongoose duplicate key error (`err.code === 11000`) → `409 Conflict` (e.g., duplicate email on register, duplicate project name, duplicate tag name).
4. Mongoose `ValidationError` → `400 Bad Request`.
5. `JsonWebTokenError` / `TokenExpiredError` → `401 Unauthorized`.
6. Fallback → `500 Internal Server Error`.

### 4.2 Authentication Middleware (`middleware/auth.js`)
- Read `req.headers.authorization`.
- Check that it starts with `'Bearer '` and extract the token.
- If missing → respond `401` (`{ success: false, message: 'Missing or invalid JWT token' }`).
- Verify token with `jwt.verify(token, process.env.JWT_SECRET)`.
- Load user with `User.findById(decoded.id).select('-password').lean()`.
- If user does not exist → respond `401`.
- Attach plain user object to `req.user` and call `next()`.

### 4.3 Role Authorization Middleware (`middleware/role.js`)
Create a reusable factory middleware (do **not** hardcode inline role checks inside route definitions):

```js
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: insufficient permissions'
      });
    }
    next();
  };
};

module.exports = authorizeRoles;
```

### 4.4 Validation Middleware (`middleware/validate.js`)
Wrap `express-validator`'s `validationResult(req)` so every invalid request is rejected **before** reaching the controller with HTTP `400` and an array of field-level errors:

```js
const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg
    }));
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }
  next();
};

module.exports = validate;
```

### 4.5 Required Validation Rules Summary (`express-validator`)
Put the validation chains in each route file (or a dedicated validator section inside each `routes/*.js`), always followed by `validate`:
- **User (Register):**
  - `name`: `.trim().isLength({ min: 2 })`
  - `email`: `.trim().isEmail().normalizeEmail()`
  - `password`: `.isLength({ min: 8 })`
  - `role` (optional): `.optional().isIn(['admin', 'developer', 'reporter'])`
- **User (Login):**
  - `email`: `.trim().isEmail().normalizeEmail()`
  - `password`: `.notEmpty()`
- **Project:**
  - `name`: `.trim().isLength({ min: 3 })` (required on `POST`, optional on `PATCH`)
- **Bug:**
  - `title`: `.trim().isLength({ min: 5 })` (required on `POST`, optional on `PATCH`)
  - `status` (optional): `.optional().isIn(['open', 'in-progress', 'resolved', 'closed'])`
  - `priority` (optional): `.optional().isIn(['low', 'medium', 'high', 'critical'])`
- **Comment:**
  - `content`: `.trim().notEmpty()`
- **Tag (Bonus):**
  - `name`: `.trim().notEmpty()`
  - `color` (optional): `.optional().matches(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/)`

---

## Step 5: Response Formatting Rule (No Raw Mongoose Documents)

The spec states:
- **Success shape:** `{ success: true, data: ... }`
- **Error shape:** `{ success: false, message: "..." }`
- **Never return raw Mongoose documents.**

To enforce this cleanly without extra libraries:
1. Use `.lean()` on read queries (`find`, `findById`, `findOne`), or call `.toObject()` after `create`/`save` and explicitly pick/format fields.
2. Write small plain-JS formatter functions inside each controller (or a shared utility function if desired) so `password` and Mongoose internals (`__v`) are never leaked.
3. For `DELETE` endpoints, return `res.status(204).send()` (no response body, matching the HTTP Status Code Reference).

---

## Step 6: Implement Core Endpoints (15 Endpoints)

### 6.1 Auth (`controllers/authController.js` & `routes/authRoutes.js`) — 2 Endpoints (Public)
1. **`POST /api/auth/register`** (`201 Created` | `409 Conflict` | `400 Bad Request`)
   - Check if `email` already exists (lowercased). If so, return `409` (`Email already registered`).
   - Create `User` with `name`, `email`, `password`, and `role` (self-selected; defaults to `'reporter'`).
   - Sign JWT (`{ id: user._id, role: user.role }`) with `process.env.JWT_SECRET`.
   - Return `201` with `{ success: true, data: { token, user: { id, name, email, role, createdAt } } }`. (Never include `password`.)
2. **`POST /api/auth/login`** (`200 OK` | `401 Unauthorized` | `400 Bad Request`)
   - Find user by lowercased `email` using `.select('+password')`.
   - Compare password via `user.comparePassword(password)`.
   - If not found or mismatch → return `401` (`Invalid email or password`).
   - Sign JWT and return `200` with `{ success: true, data: { token, user: { id, name, email, role, createdAt } } }`.

### 6.2 Users (`controllers/userController.js` & `routes/userRoutes.js`) — 1 Endpoint (Protected)
3. **`GET /api/users`** (`200 OK` | `401`)
   - Protected by `auth` middleware. All authenticated roles (`reporter`, `developer`, `admin`) can access.
   - Query `User.find().select('name email role createdAt').lean()`.
   - Return `200` with `{ success: true, data: users }`.

### 6.3 Profile (`controllers/profileController.js` & `routes/profileRoutes.js`) — 2 Endpoints (Protected)
4. **`GET /api/profile`** (`200 OK` | `401`)
   - Protected by `auth`.
   - Find `Profile.findOne({ user: req.user._id }).populate('user', 'name email role').lean()`.
   - **If it doesn't exist yet**, create it (`Profile.create({ user: req.user._id })`), then fetch/populate and return plain object.
   - Return `200` with `{ success: true, data: profile }`.
5. **`PATCH /api/profile`** (`200 OK` | `400` | `401`)
   - Protected by `auth`.
   - Allow updating only `bio`, `avatar`, `github` (pick those fields explicitly so `user` cannot be overwritten).
   - Use `findOneAndUpdate({ user: req.user._id }, { $set: updates }, { new: true, upsert: true, runValidators: true }).populate('user', 'name email role').lean()`.
   - Return `200` with `{ success: true, data: profile }`.

### 6.4 Projects (`controllers/projectController.js` & `routes/projectRoutes.js`) — 5 Endpoints (Protected)
6. **`POST /api/projects`** (`201 Created` | `400` | `401` | `403` | `409`)
   - Middleware: `auth`, `authorizeRoles('admin')`, validation.
   - Automatically include creator in members: `members: [req.user._id]` (if optional initial members are passed, deduplicate with `req.user._id`).
   - Return `201` with plain object `{ success: true, data: project }`.
7. **`GET /api/projects`** (`200 OK` | `401`)
   - Middleware: `auth`.
   - **Permission rule:**
     - `admin` → sees **all** projects (`Project.find({})`).
     - `reporter` / `developer` → sees **only projects they are a member of** (`Project.find({ members: req.user._id })`).
   - Populate `createdBy` (`name email`) and `members` (`name email role`) with `.lean()`.
   - Return `200` with `{ success: true, data: projects }`.
8. **`GET /api/projects/:id`** (`200 OK` | `401` | `403` | `404`)
   - Middleware: `auth`.
   - Find project by `id`, populate `members` (`name email role`) and `createdBy` (`name email`).
   - If not found → `404`.
   - If `req.user.role !== 'admin'` and user is not in `project.members` → `403`.
   - Return `200` with `{ success: true, data: project }`.
9. **`PATCH /api/projects/:id`** (`200 OK` | `400` | `401` | `403` | `404` | `409`)
   - Middleware: `auth`, `authorizeRoles('admin')`, validation.
   - Allow updating `name`, `description`.
   - If project not found → `404`.
   - Return `200` with `{ success: true, data: updatedProject }`.
10. **`DELETE /api/projects/:id`** (`204 No Content` | `401` | `403` | `404`)
    - Middleware: `auth`, `authorizeRoles('admin')`.
    - Find project by `id`; if not found → `404`.
    - **Full cascade delete:**
      1. Find all bug IDs belonging to the project: `const bugs = await Bug.find({ project: id }).select('_id').lean()`.
      2. Delete all comments linked to those bugs: `await Comment.deleteMany({ bug: { $in: bugIds } })`.
      3. Delete all bugs in the project: `await Bug.deleteMany({ project: id })`.
      4. Delete the project: `await Project.findByIdAndDelete(id)`.
    - Return `204` with no body (`res.status(204).send()`).

### 6.5 Bugs (`controllers/bugController.js` & `routes/bugRoutes.js`) — 5 Endpoints (Protected)
Mount bug routes at `/api/projects/:id/bugs` (using `express.Router({ mergeParams: true })` or directly in `bugRoutes.js` mounted under `/api/projects/:id/bugs` or `/api`).

11. **`POST /api/projects/:id/bugs`** (`201 Created` | `400` | `401` | `403` | `404`)
    - Middleware: `auth`, validation.
    - Verify project `:id` exists (`404` if not).
    - Verify membership: **any member** of the project (or `admin`) can report a bug; otherwise return `403`.
    - If `assignedTo` is provided:
      - Check permission: only `admin` should assign bugs (or if rejected for non-admins, return `403`).
      - Verify target user exists and `role === 'developer'` (`400` if not a developer).
    - Set `reportedBy: req.user._id` and `project: id`.
    - Return `201` with `{ success: true, data: bug }`.
12. **`GET /api/projects/:id/bugs`** (`200 OK` | `401` | `403` | `404`)
    - Middleware: `auth`.
    - Verify project `:id` exists (`404` if not). If `req.user.role !== 'admin'` and user is not in `project.members` → `403`.
    - Build Mongo filter object `{ project: id }`:
      - `status` → `filter.status = req.query.status`
      - `priority` → `filter.priority = req.query.priority`
      - `assignee` → `filter.assignedTo = req.query.assignee`
      - `tag` → `filter.tags = req.query.tag`
      - `search` → `filter.title = { $regex: req.query.search, $options: 'i' }` (escape regex special chars with standard JS `.replace(...)` to prevent regex errors)
    - Pagination:
      - `page = Math.max(parseInt(req.query.page, 10) || 1, 1)`
      - `limit = Math.max(parseInt(req.query.limit, 10) || 10, 1)`
      - `skip = (page - 1) * limit`
    - Query `Bug.find(filter)` with `.populate('reportedBy', 'name email role')`, `.populate('assignedTo', 'name email role')`, `.populate('tags', 'name color')`, `.sort({ createdAt: -1 })`, `.skip(skip)`, `.limit(limit)`, `.lean()`.
    - Also compute `total = await Bug.countDocuments(filter)` and return:
      ```json
      {
        "success": true,
        "data": {
          "bugs": [],
          "pagination": { "total": 0, "page": 1, "limit": 10, "pages": 0 }
        }
      }
      ```
13. **`GET /api/projects/:id/bugs/:bugId`** (`200 OK` | `401` | `403` | `404`)
    - Middleware: `auth`.
    - Check project exists (`404`) and access (member or `admin`, else `403`).
    - Find `Bug.findOne({ _id: bugId, project: id })` populated with `reportedBy`, `assignedTo`, `tags` and `.lean()`.
    - If not found → `404`.
    - Return `200` with `{ success: true, data: bug }`.
14. **`PATCH /api/projects/:id/bugs/:bugId`** (`200 OK` | `400` | `401` | `403` | `404`)
    - Middleware: `auth`, validation.
    - Check project `:id` exists (`404`) and bug `{ _id: bugId, project: id }` exists (`404`).
    - Enforce **role + field + ownership permissions** strictly (return **`403`** if a role tries to update a restricted field or lacks access):
      - **Reporter:**
        - Must be the bug's owner (`bug.reportedBy.toString() === req.user._id.toString()`), otherwise `403`.
        - Allowed fields: `['title', 'description', 'priority']`. If `req.body` contains any other field (e.g. `status`, `assignedTo`, `tags`), return `403`.
      - **Developer:**
        - Must be a member of project `:id`, otherwise `403`.
        - Allowed fields: `['status']`. If `req.body` contains any other field (e.g. `title`, `description`, `priority`, `assignedTo`), return `403`.
      - **Admin:**
        - Allowed on any bug: `['title', 'description', 'priority', 'status', 'assignedTo', 'tags']`.
        - If `assignedTo` is updated (and non-null), verify that the referenced user exists and has `role === 'developer'` (`400` if invalid).
    - Apply updates and return `200` with populated plain bug object.
15. **`DELETE /api/projects/:id/bugs/:bugId`** (`204 No Content` | `401` | `403` | `404`)
    - Middleware: `auth`, `authorizeRoles('admin')`.
    - Find bug `{ _id: bugId, project: id }`; if not found → `404`.
    - Delete associated comments (`await Comment.deleteMany({ bug: bugId })`) and then delete the bug.
    - Return `204` with no body.

---

## Step 7: Implement Bonus Endpoints (8 Endpoints)

### 7.1 Project Members (`controllers/memberController.js` & `routes/projectRoutes.js`) — 3 Endpoints
16. **`POST /api/projects/:id/members`** (`200 OK` or `201 Created` | `400` | `401` | `403` | `404` | `409`)
    - Middleware: `auth`, `authorizeRoles('admin')`.
    - Accept `{ userId }` in body; verify project exists (`404`) and target user exists (`404`).
    - If user is already in `project.members`, return `409` (or add with `$addToSet`).
    - Return updated project members as plain objects.
17. **`GET /api/projects/:id/members`** (`200 OK` | `401` | `403` | `404`)
    - Middleware: `auth`.
    - Find project and populate `members` (`name email role`). If not found → `404`.
    - Enforce member-only / admin access (`403` if non-member non-admin).
    - Return `200` with `{ success: true, data: project.members }`.
18. **`DELETE /api/projects/:id/members/:userId`** (`204 No Content` | `401` | `403` | `404`)
    - Middleware: `auth`, `authorizeRoles('admin')`.
    - Find project (`404`). Check user is a member (`404` if not).
    - Remove `userId` from `project.members` (`$pull`) and save.
    - Return `204` with no body.

### 7.2 Tags (`controllers/tagController.js` & `routes/tagRoutes.js`) — 2 Endpoints
19. **`POST /api/tags`** (`201 Created` | `400` | `401` | `403` | `409`)
    - Middleware: `auth`, `authorizeRoles('admin')`, validation (`name` required).
    - Check duplicate tag name (`409`).
    - Create tag (`name`, `color`) and return `201` with plain object.
20. **`GET /api/tags`** (`200 OK` | `401`)
    - Middleware: `auth` (all roles can view tags).
    - Fetch `Tag.find().sort({ name: 1 }).lean()`.
    - Return `200` with `{ success: true, data: tags }`.

### 7.3 Comments (`controllers/commentController.js` & `routes/commentRoutes.js`) — 3 Endpoints
Mount at `/api/bugs/:bugId/comments`.
21. **`POST /api/bugs/:bugId/comments`** (`201 Created` | `400` | `401` | `403` | `404`)
    - Middleware: `auth`, validation (`content` non-empty).
    - Verify bug `:bugId` exists (`404`).
    - Verify user has access to the bug's project (project member or `admin`, else `403`).
    - Create `Comment` with `{ content, bug: bugId, author: req.user._id }`, populate `author` (`name email role`), return `201` plain object.
22. **`GET /api/bugs/:bugId/comments`** (`200 OK` | `401` | `403` | `404`)
    - Middleware: `auth`.
    - Verify bug `:bugId` exists (`404`) and project access (`403` if non-member non-admin).
    - Query `Comment.find({ bug: bugId }).populate('author', 'name email role').sort({ createdAt: 1 }).lean()`.
    - Return `200` with `{ success: true, data: comments }`.
23. **`DELETE /api/bugs/:bugId/comments/:commentId`** (`204 No Content` | `401` | `403` | `404`)
    - Middleware: `auth`.
    - Find comment `{ _id: commentId, bug: bugId }`; if not found → `404`.
    - Permission rule: `admin` can delete **any** comment; `reporter` and `developer` can delete **own comment only** (`comment.author.toString() === req.user._id.toString()`), otherwise `403`.
    - Delete comment and return `204` with no body.

---

## Step 8: Wire Up `app.js` and `server.js`

### 8.1 `app.js`
1. Create Express app: `const app = express();`
2. Configure CORS using `cors`:
   ```js
   app.use(cors({
     origin: process.env.CLIENT_URL || 'http://localhost:5173',
     credentials: true
   }));
   ```
3. Body parser: `app.use(express.json());`
4. Mount Swagger UI at `/api-docs`:
   ```js
   app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
   ```
5. Mount route modules:
   - `app.use('/api/auth', authRoutes);`
   - `app.use('/api/users', userRoutes);`
   - `app.use('/api/profile', profileRoutes);`
   - `app.use('/api/projects', projectRoutes);`
   - `app.use('/api/projects/:id/bugs', bugRoutes);`
   - `app.use('/api/tags', tagRoutes);`
   - `app.use('/api/bugs/:bugId/comments', commentRoutes);`
6. Add a 404 fallback route for unmatched endpoints (`404 { success: false, message: 'Route not found' }`).
7. Register the global error handler middleware **last**: `app.use(errorHandler);`

### 8.2 `server.js`
1. Call `require('dotenv').config();` at the very top.
2. Call `connectDB()` and only start `app.listen(PORT, ...)` once MongoDB connects.
3. Log `Server running on port ${PORT}` and `Swagger docs available at http://localhost:${PORT}/api-docs`.

---

## Step 9: Document All Endpoints with Swagger (`config/swagger.js`)

Configure `swagger-jsdoc` with OpenAPI 3.0:
1. Define `components.securitySchemes.bearerAuth`:
   ```js
   securitySchemes: {
     bearerAuth: {
       type: 'http',
       scheme: 'bearer',
       bearerFormat: 'JWT'
     }
   }
   ```
2. Define reusable `components.schemas`:
   - `UserRegister`, `UserLogin`, `ProfileUpdate`, `ProjectInput`, `BugCreate`, `BugUpdate`, `MemberInput`, `TagInput`, `CommentInput`, `SuccessResponse`, `ErrorResponse`, `ValidationErrorResponse`.
3. Point `apis: ['./routes/*.js']` so JSDoc `@swagger` annotations above every route document:
   - Summary & tags (`Auth`, `Users`, `Profile`, `Projects`, `Bugs`, `Project Members`, `Tags`, `Comments`)
   - `security: [{ bearerAuth: [] }]` on all protected routes (and omit on `/api/auth/register` & `/api/auth/login`)
   - Path params (`id`, `bugId`, `userId`, `commentId`)
   - Query params (`status`, `priority`, `assignee`, `tag`, `search`, `page`, `limit` on `GET /api/projects/:id/bugs`)
   - Request body schemas and example responses (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`).

---

## Step 10: Verification Checklist Against the PDF

Start the server with `npm run dev`, open `http://localhost:5000/api-docs`, and verify every item:

- [ ] **Swagger UI (`/api-docs`):** Loads cleanly, `Authorize` button accepts JWT Bearer token, and all 23 endpoints are testable directly from Swagger UI.
- [ ] **Auth & Security:** Passwords hashed with `bcryptjs`, never returned in any API response; protected routes return `401` without a valid JWT.
- [ ] **Validation (`400`):** Invalid user (`name < 2`, bad email, `password < 8`), project (`name < 3`), bug (`title < 5`), or comment (empty `content`) returns `400` with field-level errors before hitting controllers.
- [ ] **Conflicts (`409`):** Duplicate email on register (and duplicate project/tag names) returns `409`.
- [ ] **Roles & Ownership (`403`):**
  - Reporter/Developer cannot create/update/delete projects, add/remove members, create tags, or delete bugs.
  - `GET /api/projects` returns only member projects for Reporter/Developer, and all projects for Admin.
  - `PATCH /api/projects/:id/bugs/:bugId` returns `403` when Reporter updates `status`/`assignedTo` or another user's bug, or when Developer updates `title`/`description`/`priority`/`assignedTo`.
  - `assignedTo` only accepts a user with role `developer`.
  - `DELETE /api/bugs/:bugId/comments/:commentId` allows own comment for Reporter/Developer, any comment for Admin.
- [ ] **Bug Filtering & Pagination:** `GET /api/projects/:id/bugs?status=&priority=&assignee=&tag=&search=&page=1&limit=10` filters accurately and performs case-insensitive partial title search.
- [ ] **Cascade Delete:** `DELETE /api/projects/:id` deletes the project, all its bugs, and all comments on those bugs, returning `204` with empty body.
- [ ] **Response Shapes:** Every success returns `{ success: true, data: ... }` (plain objects, no raw Mongoose docs), every error returns `{ success: false, message: "..." }`, and every `DELETE` returns `204`.
