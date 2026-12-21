# Bug Tracker UI — Evaluator Demo & Frontend Testing Guide

Use this guide alongside [API_TESTING_EXAMPLES.md](../bug-tracker-api/API_TESTING_EXAMPLES.md) to demonstrate all **Core** and **Bonus** frontend features, TypeScript types, 3-layer state architecture, custom hooks, controlled form validations, role-based rendering (**RBAC**), and live backend integration in front of an evaluator.

---

## Start Both Apps & Open DevTools

1. **Start Backend** (`http://localhost:5000`):
   ```powershell
   cd bug-tracker-api
   npm run dev
   ```
2. **Start Frontend** (`http://localhost:5173`):
   ```powershell
   cd bug-tracker-ui
   npm run dev
   ```
3. Open **`http://localhost:5173`** in your browser and press **F12** to keep **DevTools → Network** and **Application → Local Storage** visible for the evaluator.

---

## Part 1: Fast Evaluator Demo Walkthrough

Follow these steps in order so every route, hook, validation rule, and role permission flows naturally.

### Step 1 — Route Guards, Controlled Auth Forms & Axios Interceptors (`/register`, `/login`, `*`)

1. **Protected Route Guard (Logged Out)**:
   - Visit `http://localhost:5173/dashboard` and `http://localhost:5173/profile` while logged out.
   - **Show evaluator:** `ProtectedRoute` redirects unauthenticated users straight to `/login`.
2. **Controlled Register Form Validation (`/register`)**:
   - Click **Register** and submit an empty form.
   - **Show evaluator:** Field-level validation errors render using `useState` (no form libraries):
     - Name < 2 chars → `"Name must be at least 2 characters"`
     - No role selected → `"Role is required"`
     - Invalid email → `"Please enter a valid email address"`
     - Password < 8 chars → `"Password must be at least 8 characters"`
3. **Register 3 Role Accounts** *(use these emails so Step 2's seed script works seamlessly)*:
   - **Admin**: Name `Alice Admin`, Role `admin`, Email `alice.ui@example.com`, Password `Password123!` → auto-logs in and redirects to `/dashboard` → click **Logout**.
   - **Developer**: Name `Bob Developer`, Role `developer`, Email `bob.ui@example.com`, Password `Password123!` → click **Logout**.
   - **Reporter**: Name `Charlie Reporter`, Role `reporter`, Email `charlie.ui@example.com`, Password `Password123!`.
4. **Session Persistence & Public Route Guard**:
   - Stay logged in as `charlie.ui@example.com`, refresh the page (`F5`) → **Show evaluator:** `AuthContext` restores `token` and `user` from `localStorage` on mount via `useEffect`.
   - Manually type `http://localhost:5173/login` in the address bar → redirects back to `/dashboard`.
   - Visit `http://localhost:5173/does-not-exist` → renders `NotFoundPage` (`404` — `"Page not found"`).
5. **Axios `401` Response Interceptor Demo**:
   - In DevTools → **Application → Local Storage**, edit `token` to `"bad_token"`, then refresh `/profile`.
   - **Show evaluator:** Backend returns `401 Unauthorized`, the Axios/RTK Query `401` interceptor automatically calls `logout()` and redirects to `/login`.
   - Log back in as `charlie.ui@example.com` (`Password123!`) via `/login` (showing invalid login error first if desired).

---

### Step 2 — Dashboard Empty State & Quick Project/Bug Seeding (`/dashboard`)

1. **Empty State (as Charlie Reporter)**:
   - On `/dashboard`, **show evaluator:** `"You are not a member of any projects yet"` renders because Charlie is not yet added to any project.
2. **Seed 1 Project, Members, Tags & 11 Bugs (PowerShell)**:
   - Run this snippet in a separate PowerShell window to quickly populate realistic data for the demo (creates `"E-Commerce App"`, adds Bob & Charlie, creates `"Auth"` & `"UI"` tags, and creates 11 bugs so you can demo pagination immediately):
   ```powershell
   $admin = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/auth/login" -ContentType "application/json" -Body '{"email":"alice.ui@example.com","password":"Password123!"}'
   $h = @{ Authorization = "Bearer $($admin.data.token)" }

   $users = (Invoke-RestMethod -Method Get -Uri "http://localhost:5000/api/users" -Headers $h).data
   $bobId = ($users | Where-Object { $_.email -eq "bob.ui@example.com" })._id
   $charlieId = ($users | Where-Object { $_.email -eq "charlie.ui@example.com" })._id

   $proj = (Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects" -Headers $h -ContentType "application/json" -Body '{"name":"E-Commerce App","description":"Online store frontend rebuild"}').data
   $pid = $proj._id

   Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects/$pid/members" -Headers $h -ContentType "application/json" -Body "{`"userId`":`"$bobId`"}" | Out-Null
   Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects/$pid/members" -Headers $h -ContentType "application/json" -Body "{`"userId`":`"$charlieId`"}" | Out-Null

   $tagAuth = (Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/tags" -Headers $h -ContentType "application/json" -Body '{"name":"Auth","color":"#ef4444"}').data._id
   $tagUi   = (Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/tags" -Headers $h -ContentType "application/json" -Body '{"name":"UI","color":"#3b82f6"}').data._id

   1..11 | ForEach-Object {
     $prio = @("low","medium","high","critical")[$_ % 4]
     Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/projects/$pid/bugs" -Headers $h -ContentType "application/json" -Body "{`"title`":`"Checkout bug #$_ - discount calculation issue`",`"description`":`"Sample seeded bug #$_ for pagination and filtering demo.`",`"priority`":`"$prio`",`"tags`":[`"$tagAuth`",`"$tagUi`"]}" | Out-Null
   }
   Write-Output "Seeded project $pid with 11 bugs!"
   ```
3. **Verify Dashboard Project Card**:
   - Refresh `/dashboard` → **Show evaluator:** **E-Commerce App** appears with `11 open` and `11 total` badges fetched via RTK Query (`useGetProjectsQuery()`).
   - Click the card → navigates to `/projects/:id`.

---

### Step 3 — Project Page: Filters, `useDebounce`, Pagination & Create Bug Modal (`/projects/:id`)

1. **Create Bug Modal (`+ Report Bug`)**:
   - Click **+ Report Bug** → **Show evaluator:** Opens as a modal on `ProjectPage` (not a separate route).
   - Submit empty → shows validation errors (`title` min 5 chars, `description` required, `priority` required).
   - Enter:
     - **Title**: `Cart total miscalculation on checkout`
     - **Description**: `Applying a 10% coupon and updating quantity does not recalculate order total.`
     - **Priority**: `critical`
     - **Tags (Bonus)**: select `UI`
   - Click **Create Bug** → **Show evaluator:**
     - `useCreateBugMutation()` sends `POST /api/projects/:id/bugs` (`201`).
     - Modal closes & resets automatically.
     - Green `"Bug created successfully!"` feedback appears and clears after **3 seconds**.
     - RTK Query invalidates the `Bugs` tag and updates the table + Dashboard stats automatically.
2. **Filter Bar (`useBugFilters`) & 500ms Debounced Search (`useDebounce`)**:
   - Select **Priority**: `critical` and **Status**: `open` → point out query params in Network tab (`?status=open&priority=critical&page=1&limit=10`).
   - Type `miscalculation` in `Search bugs...` → **Show evaluator:** Network tab does not fire on every keystroke; it fires once after **500ms** (`search=miscalculation`).
   - Type `zzzzz` → renders empty state `"No bugs found"`. Click **Clear** to reset.
3. **Pagination Controls**:
   - Scroll to the bottom → **Show evaluator:** `Showing 1–10 of 12 bugs`, **`← Prev`** is disabled on page 1, click **`Next →`** to load `page=2` (`Showing 11–12 of 12 bugs`), and **`Next →`** is disabled on the final page.

---

### Step 4 — Bug Detail, Role-Based Rendering, Edit Modal & Comments (`/projects/:id/bugs/:bugId`)

Click **`Cart total miscalculation on checkout`** to open `/projects/:id/bugs/:bugId`, then demonstrate **RBAC** across the 3 roles:

1. **As Admin (`alice.ui@example.com`)**:
   - Log in as Alice and open the project → show **Manage Members** button (Admin only) to add/remove project members.
   - Open the bug detail page → **Show evaluator:**
     - **Assign Bug** dropdown (lists `developer` users only) → select `Bob Developer` → `PATCH` updates Assignee immediately.
     - **Edit Bug** button → opens modal pre-populated from `useGetBugQuery()`, includes **Status** dropdown (`open`, `in-progress`, `resolved`, `closed`) → save and show 3-second green feedback.
     - **Comments *(Bonus)*** → confirm `"No comments yet"` when empty, test empty submit error, post `"Assigned to Bob for discount recalculation fix"`, and show delete button.
     - **Delete Bug** button (Admin only) → delete one of the seeded bugs (`Checkout bug #1`) to confirm `DELETE` (`204`) and redirect back to `/projects/:id`.
2. **As Developer (`bob.ui@example.com`)**:
   - Log in as Bob and open the bug detail page → **Show evaluator:**
     - **Assign Bug** dropdown and **Delete Bug** button are **hidden**.
     - Click **Edit Bug** → **Status** dropdown is enabled while `Title`, `Description`, and `Priority` are disabled (matching backend developer permissions). Update status to `in-progress` and save.
3. **As Reporter (`charlie.ui@example.com`)**:
   - Log in as Charlie:
     - Open a bug created by Alice → **Edit Bug**, **Assign Bug**, and **Delete Bug** are **hidden**.
     - Create a bug as Charlie (`+ Report Bug`) and open it → **Edit Bug** is visible, and inside the modal the **Status** dropdown is **not rendered**.

---

### Step 5 — Profile Page (`/profile`)

1. Click your username in the Navbar → navigates to `/profile`.
2. **Show evaluator:** User card shows avatar/initial, name, email, and role badge; form fields are pre-populated via `useGetProfileQuery()`.
3. **Validation Check**:
   - Enter `ftp://invalid` in `AVATAR URL` or `GITHUB URL`, or `> 300` characters in `BIO` → submit to show field-level errors.
4. **Update & 3-Second Feedback**:
   - Enter valid `BIO`, `AVATAR URL` (`https://avatars.githubusercontent.com/u/9919?v=4`), and `GITHUB URL` (`https://github.com/KINGTEJAS1018`) → click **Save Profile**.
   - **Show evaluator:** `PATCH /api/profile` (`200`), green `"Profile updated successfully!"` clears after **3 seconds**, avatar preview updates, and refreshing (`F5`) keeps the saved data.

---

## Part 2: Evaluator Architecture Quick-Reference

Use this table if the evaluator asks to inspect specific code requirements from the PDF:

| Assignment Requirement | Where to Show in Code |
| :--- | :--- |
| TypeScript + React 18 + Vite + `.env` | [tsconfig.json](./tsconfig.json), [package.json](./package.json), [.env](./.env), [src/vite-env.d.ts](./src/vite-env.d.ts) |
| Context API (`AuthContext` + `localStorage`) | [src/context/AuthContext.tsx](./src/context/AuthContext.tsx) |
| Axios instance + Request/401 Response Interceptors | [src/utils/axiosInstance.ts](./src/utils/axiosInstance.ts) |
| Redux Store + RTK Query Endpoints & Cache Tags | [src/app/store.ts](./src/app/store.ts), [src/api/baseApi.ts](./src/api/baseApi.ts), [src/api/bugsApi.ts](./src/api/bugsApi.ts), [src/api/projectsApi.ts](./src/api/projectsApi.ts) |
| 3 Custom Hooks (`src/hooks/`) | [useAuth.ts](./src/hooks/useAuth.ts), [useDebounce.ts](./src/hooks/useDebounce.ts), [useBugFilters.ts](./src/hooks/useBugFilters.ts) |
| React Router v6 + `ProtectedRoute` + `404` | [src/App.tsx](./src/App.tsx), [src/components/ProtectedRoute.tsx](./src/components/ProtectedRoute.tsx), [src/pages/NotFoundPage.tsx](./src/pages/NotFoundPage.tsx) |
| Controlled Forms + Validation + 3s Feedback | [LoginPage.tsx](./src/pages/LoginPage.tsx), [RegisterPage.tsx](./src/pages/RegisterPage.tsx), [CreateBugModal.tsx](./src/components/CreateBugModal.tsx), [EditBugModal.tsx](./src/components/EditBugModal.tsx), [ProfilePage.tsx](./src/pages/ProfilePage.tsx) |
| `useMemo` / `useCallback` + Pagination + RBAC | [src/pages/ProjectPage.tsx](./src/pages/ProjectPage.tsx), [src/pages/BugDetailPage.tsx](./src/pages/BugDetailPage.tsx) |
