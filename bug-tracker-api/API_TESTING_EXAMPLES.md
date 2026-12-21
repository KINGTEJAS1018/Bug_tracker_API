# Bug Tracker REST API — Evaluator Demo & Manual Testing Guide

Use this guide to demonstrate all **23 endpoints** (**15 Core** + **8 Bonus**), role-based access control (**RBAC**), validation (`400`), auth (`401`), conflicts (`409`), and cascade deletion (`204`) cleanly in front of an evaluator.

---

## Start the App & Open Swagger UI

1. Start the server:
   ```powershell
   npm run dev
   ```
2. Open Swagger UI in your browser:
   **`http://localhost:5000/api-docs`**
3. **How to switch users in Swagger UI during the demo:**
   - Run `/api/auth/register` (or `/api/auth/login`) and copy `data.token` from the response.
   - Click the **Authorize** button (top right of Swagger UI), paste the token (do **not** type `Bearer `), click **Authorize**, then **Close**.

---

## Part 1: Fast Evaluator Demo in Swagger UI (`/api-docs`)

The endpoints in Swagger UI follow the exact order below. Follow these steps in order so IDs flow naturally from one step to the next:

### Step 1 — Auth (`POST /api/auth/register`, `POST /api/auth/login`)
Create **3 users** (one for each role) and save their `token` and `user.id`:

1. **Admin** (`POST /api/auth/register` → `201`):
   ```json
   {
     "name": "Alice Admin",
     "email": "alice.admin@example.com",
     "password": "Password123!",
     "role": "admin"
   }
   ```
2. **Developer** (`POST /api/auth/register` → `201`):
   ```json
   {
     "name": "Bob Developer",
     "email": "bob.dev@example.com",
     "password": "Password123!",
     "role": "developer"
   }
   ```
3. **Reporter** (`POST /api/auth/register` → `201`, `role` omitted so default `reporter` applies):
   ```json
   {
     "name": "Charlie Reporter",
     "email": "charlie.rep@example.com",
     "password": "Password123!"
   }
   ```
4. **Login** (`POST /api/auth/login` → `200`):
   ```json
   {
     "email": "alice.admin@example.com",
     "password": "Password123!"
   }
   ```
   *(Copy the **Admin token** and click **Authorize** in Swagger UI.)*

> **Quick Demo Check (`409` & `400`):** Re-submitting `alice.admin@example.com` returns `409 Conflict`. Sending `"password": "123"` returns `400` with field-level `errors`.

---

### Step 2 — Users (`GET /api/users`)
- Execute `GET /api/users` → **`200`**
- **Show evaluator:** Returns `name`, `email`, `role` for all users; `password` is **never** returned.

---

### Step 3 — Profile (`GET /api/profile`, `PATCH /api/profile`)
1. Execute `GET /api/profile` → **`200`** *(auto-creates profile if it didn't exist).*
2. Execute `PATCH /api/profile` → **`200`**:
   ```json
   {
     "bio": "Lead Backend Engineer",
     "avatar": "https://example.com/alice.png",
     "github": "https://github.com/KINGTEJAS1018"
   }
   ```

---

### Step 4 — Projects (`POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id`)
*(Authorized as **Admin**)*

1. **Create Project** (`POST /api/projects` → `201`):
   ```json
   {
     "name": "Bug Tracker Platform",
     "description": "Production issue tracking API"
   }
   ```
   *(Copy `data._id` as `PROJECT_ID`. Creator is automatically added to `members`.)*
2. **List Projects** (`GET /api/projects` → `200`) — Admin sees all projects.
3. **Get Single Project** (`GET /api/projects/{id}` → `200`) — Populated with `members` names.
4. **Update Project** (`PATCH /api/projects/{id}` → `200`):
   ```json
   {
     "description": "Updated project description"
   }
   ```
*(Hold off on `DELETE /api/projects/{id}` until Step 8 so you can demonstrate full cascade deletion of bugs and comments!)*

---

### Step 5 — Add Project Members & Tags Before Creating Bugs *(Bonus Endpoints)*
*(Authorized as **Admin**)*

1. **Add Developer & Reporter to Project** (`POST /api/projects/{id}/members` → `201`):
   - Call once with Developer ID:
     ```json
     { "userId": "<DEV_USER_ID>" }
     ```
   - Call again with Reporter ID:
     ```json
     { "userId": "<REPORTER_USER_ID>" }
     ```
2. **List Project Members** (`GET /api/projects/{id}/members` → `200`).
3. **Create a Tag** (`POST /api/tags` → `201`):
   ```json
   {
     "name": "Auth",
     "color": "#ef4444"
   }
   ```
   *(Copy `data._id` as `TAG_ID`.)*
4. **List Tags** (`GET /api/tags` → `200`).

---

### Step 6 — Bugs (`POST`, `GET`, `GET /:bugId`, `PATCH /:bugId`, `DELETE /:bugId`)

1. **Authorize as Reporter** (click **Authorize** → paste `Reporter` token) and **Report a Bug** (`POST /api/projects/{id}/bugs` → `201`):
   ```json
   {
     "title": "Login button freezes on Safari",
     "description": "1. Open /login on Safari. 2. Click Submit.",
     "priority": "high",
     "tags": ["<TAG_ID>"]
   }
   ```
   *(Copy `data._id` as `BUG_ID`.)*
2. **Filter, Search & Paginate** (`GET /api/projects/{id}/bugs` → `200`):
   - Set query params: `status=open`, `priority=high`, `tag=<TAG_ID>`, `search=safari`, `page=1`, `limit=10`.
3. **Get Single Bug** (`GET /api/projects/{id}/bugs/{bugId}` → `200`) — Populated `reportedBy`, `assignedTo`, and `tags`.
4. **Demonstrate Field-Level PATCH RBAC** (`PATCH /api/projects/{id}/bugs/{bugId}`):
   - **As Reporter:**
     - `{"title": "Login freezes on Safari 17", "priority": "critical"}` → **`200`** *(own bug)*
     - `{"status": "closed"}` → **`403 Forbidden`** *(Reporter cannot change status)*
   - **Authorize as Developer:**
     - `{"status": "in-progress"}` → **`200`** *(Developer can update status)*
     - `{"priority": "low"}` → **`403 Forbidden`** *(Developer cannot update priority)*
   - **Authorize as Admin:**
     - `{"assignedTo": "<DEV_USER_ID>", "status": "resolved"}` → **`200`** *(Admin can assign to a `developer`)*
     - `{"assignedTo": "<REPORTER_USER_ID>"}` → **`400 Bad Request`** *(`assignedTo` must be a `developer`)*

---

### Step 7 — Comments *(Bonus Endpoints)*

1. **Authorize as Reporter** → **Add Comment** (`POST /api/bugs/{bugId}/comments` → `201`):
   ```json
   {
     "content": "Reproduced in private browsing mode as well."
   }
   ```
   *(Copy `data._id` as `REP_COMMENT_ID`.)*
2. **Authorize as Developer** → **Add Comment** (`POST /api/bugs/{bugId}/comments` → `201`):
   ```json
   {
     "content": "Fixed event listener binding; ready for verification."
   }
   ```
   *(Copy `data._id` as `DEV_COMMENT_ID`.)*
3. **Get Comments** (`GET /api/bugs/{bugId}/comments` → `200`) — Populated with author names.
4. **Comment Delete RBAC** (`DELETE /api/bugs/{bugId}/comments/{commentId}`):
   - **As Reporter:** delete `DEV_COMMENT_ID` → **`403 Forbidden`** *(own only)*.
   - **As Reporter:** delete `REP_COMMENT_ID` → **`204 No Content`**.

---

### Step 8 — Cleanup & Cascade Delete Demo
*(Authorize as **Admin**)*

1. **Remove a Member** (`DELETE /api/projects/{id}/members/{userId}` → `204`).
2. **Delete a Bug** (`DELETE /api/projects/{id}/bugs/{bugId}` → `204`) *(or leave a bug + comment to show project cascade delete next)*.
3. **Cascade Delete Project** (`DELETE /api/projects/{id}` → `204`):
   - **Show evaluator:** Subsequent `GET /api/projects/{id}` returns **`404`**, and all bugs and comments under that project are deleted too.

---

## Part 2: PowerShell Copy-Paste Script (All 23 Endpoints in PDF Order)

If you want to run everything quickly from PowerShell instead of clicking through Swagger UI, run these blocks in order:

```powershell
# ==========================================
# 1. AUTH (POST /register, POST /login)
# ==========================================
$adminRes = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/auth/register" -ContentType "application/json" -Body '{"name":"Alice Admin","email":"alice.demo@example.com","password":"Password123!","role":"admin"}'
$devRes   = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/auth/register" -ContentType "application/json" -Body '{"name":"Bob Dev","email":"bob.demo@example.com","password":"Password123!","role":"developer"}'
$repRes   = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/auth/register" -ContentType "application/json" -Body '{"name":"Charlie Rep","email":"charlie.demo@example.com","password":"Password123!"}'

$adminHeaders = @{ Authorization = "Bearer $($adminRes.data.token)" }
$devHeaders   = @{ Authorization = "Bearer $($devRes.data.token)" }
$repHeaders   = @{ Authorization = "Bearer $($repRes.data.token)" }
$devId = $devRes.data.user.id
$repId = $repRes.data.user.id

Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/auth/login" -ContentType "application/json" -Body '{"email":"alice.demo@example.com","password":"Password123!"}'

# ==========================================
# 2. USERS (GET /api/users)
# ==========================================
Invoke-RestMethod -Method Get -Uri "http://localhost:5000/api/users" -Headers $repHeaders

# ==========================================
# 3. PROFILE (GET / PATCH /api/profile)
# ==========================================
Invoke-RestMethod -Method Get   -Uri "http://localhost:5000/api/profile" -Headers $devHeaders
Invoke-RestMethod -Method Patch -Uri "http://localhost:5000/api/profile" -Headers $devHeaders -ContentType "application/json" -Body '{"bio":"Node.js Developer","github":"https://github.com/bobdev"}'

# ==========================================
# 4. PROJECTS (POST, GET, GET /:id, PATCH)
# ==========================================
$projRes = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects" -Headers $adminHeaders -ContentType "application/json" -Body '{"name":"Demo Bug Tracker","description":"Assignment demo project"}'
$projectId = $projRes.data._id

Invoke-RestMethod -Method Get   -Uri "http://localhost:5000/api/projects" -Headers $adminHeaders
Invoke-RestMethod -Method Get   -Uri "http://localhost:5000/api/projects/$projectId" -Headers $adminHeaders
Invoke-RestMethod -Method Patch -Uri "http://localhost:5000/api/projects/$projectId" -Headers $adminHeaders -ContentType "application/json" -Body '{"description":"Updated demo project"}'

# ==========================================
# 5. PROJECT MEMBERS [Bonus] (POST, GET, DELETE)
# ==========================================
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects/$projectId/members" -Headers $adminHeaders -ContentType "application/json" -Body "{`"userId`":`"$devId`"}"
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects/$projectId/members" -Headers $adminHeaders -ContentType "application/json" -Body "{`"userId`":`"$repId`"}"
Invoke-RestMethod -Method Get  -Uri "http://localhost:5000/api/projects/$projectId/members" -Headers $repHeaders

# ==========================================
# 6. TAGS [Bonus] (POST, GET)
# ==========================================
$tagRes = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/tags" -Headers $adminHeaders -ContentType "application/json" -Body '{"name":"Critical","color":"#ef4444"}'
$tagId = $tagRes.data._id
Invoke-RestMethod -Method Get -Uri "http://localhost:5000/api/tags" -Headers $repHeaders

# ==========================================
# 7. BUGS (POST, GET + filters, GET /:bugId, PATCH, DELETE)
# ==========================================
$bug1Res = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects/$projectId/bugs" -Headers $repHeaders -ContentType "application/json" -Body "{`"title`":`"Login page freezes on Safari`",`"description`":`"Steps to reproduce`",`"priority`":`"high`",`"tags`":[`"$tagId`"]}"
$bugId = $bug1Res.data._id

$bug2Res = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects/$projectId/bugs" -Headers $adminHeaders -ContentType "application/json" -Body "{`"title`":`"Export CSV timeout`",`"priority`":`"medium`",`"assignedTo`":`"$devId`"}"
$bug2Id = $bug2Res.data._id

Invoke-RestMethod -Method Get   -Uri "http://localhost:5000/api/projects/$projectId/bugs?status=open&priority=high&tag=$tagId&search=safari&page=1&limit=10" -Headers $devHeaders
Invoke-RestMethod -Method Get   -Uri "http://localhost:5000/api/projects/$projectId/bugs/$bugId" -Headers $repHeaders
Invoke-RestMethod -Method Patch -Uri "http://localhost:5000/api/projects/$projectId/bugs/$bugId" -Headers $repHeaders -ContentType "application/json" -Body '{"priority":"critical"}'
Invoke-RestMethod -Method Patch -Uri "http://localhost:5000/api/projects/$projectId/bugs/$bugId" -Headers $devHeaders -ContentType "application/json" -Body '{"status":"in-progress"}'
Invoke-RestMethod -Method Patch -Uri "http://localhost:5000/api/projects/$projectId/bugs/$bugId" -Headers $adminHeaders -ContentType "application/json" -Body "{`"assignedTo`":`"$devId`",`"status`":`"resolved`"}"

# ==========================================
# 8. COMMENTS [Bonus] (POST, GET, DELETE)
# ==========================================
$c1Res = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/bugs/$bugId/comments" -Headers $repHeaders -ContentType "application/json" -Body '{"content":"Happens on macOS Safari 17."}'
$commentId = $c1Res.data._id
Invoke-RestMethod -Method Get -Uri "http://localhost:5000/api/bugs/$bugId/comments" -Headers $devHeaders
Invoke-WebRequest -Method Delete -Uri "http://localhost:5000/api/bugs/$bugId/comments/$commentId" -Headers $repHeaders

# ==========================================
# 9. CLEANUP & CASCADE DELETE (204)
# ==========================================
Invoke-WebRequest -Method Delete -Uri "http://localhost:5000/api/projects/$projectId/bugs/$bug2Id" -Headers $adminHeaders
Invoke-WebRequest -Method Delete -Uri "http://localhost:5000/api/projects/$projectId/members/$repId" -Headers $adminHeaders
Invoke-WebRequest -Method Delete -Uri "http://localhost:5000/api/projects/$projectId" -Headers $adminHeaders
```

---

## Part 3: Evaluator Error & Status Code Checklist (`curl.exe`)

Use `curl.exe -i` when you want to show exact HTTP status codes (`400`, `401`, `403`, `404`, `409`):

| Status | What It Proves | Quick Command |
| :--- | :--- | :--- |
| **`400`** | `express-validator` field errors | `curl.exe -i -X POST http://localhost:5000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"A\",\"email\":\"bad\",\"password\":\"123\"}"` |
| **`401`** | Missing/invalid JWT | `curl.exe -i http://localhost:5000/api/projects` |
| **`403`** | Wrong role / restricted PATCH field | `curl.exe -i -X POST http://localhost:5000/api/projects -H "Authorization: Bearer $repToken" -H "Content-Type: application/json" -d "{\"name\":\"Blocked\"}"` |
| **`404`** | Resource not found | `curl.exe -i http://localhost:5000/api/projects/000000000000000000000000 -H "Authorization: Bearer $adminToken"` |
| **`409`** | Duplicate email / project / tag | Re-register `alice.demo@example.com` |
