# SwiftParcel – Courier Booking & Tracking System (SET A)

**Course:** ITUE301 – Advanced Web Development Frameworks  
**Tech Stack:** React + Vite, React Router, Node.js + Express.js, MongoDB + Mongoose, JWT + bcrypt, `node-cache`, Node.js `EventEmitter`

SwiftParcel is a full-stack courier booking, tracking, and hub operations management application. Customers can register, log in, book parcels with live charge calculation, filter their parcels by status, and cancel booked parcels. Agents can manage hub operational status and advance parcel delivery stages forward.

---

## Folder Structure

```text
AWDF/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env                  # Local environment variables (gitignored)
│   ├── package.json
│   ├── server.js
│   ├── config/
│   │   ├── cache.js          # node-cache instance (60s TTL)
│   │   └── db.js             # Mongoose MongoDB connection
│   ├── events/
│   │   └── parcelEvents.js   # Shared EventEmitter instance
│   ├── listeners/
│   │   └── notificationListener.js # Async 2s SMS simulation listener
│   ├── middleware/
│   │   ├── authGuard.js      # JWT verification
│   │   ├── authorize.js      # Role-based access control
│   │   ├── errorHandler.js   # 404 & global error handler (ValidationError, 11000, CastError)
│   │   ├── requestLogger.js  # Request/response logger
│   │   └── validateParcel.js # Parcel payload validation
│   ├── models/
│   │   ├── Customer.js       # Customer/Agent schema (email unique/lowercase, password select:false)
│   │   ├── Hub.js            # Hub schema (6-digit pincode validation)
│   │   └── Parcel.js         # Parcel schema (compound index on customerId + createdAt)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   └── seed/
│       └── seedData.js       # Seeds 4 hubs (1 non-operational) + demo customer & agent
└── frontend/
    ├── .env                  # VITE_API_URL (gitignored)
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx           # Routes + React.lazy/Suspense for AgentPanel
        ├── index.css
        ├── main.jsx
        ├── api/
        │   └── apiClient.js  # Fetch wrapper using VITE_API_URL
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        └── pages/
            ├── AgentPanel.jsx
            ├── BookParcelPage.jsx
            ├── LoginPage.jsx
            └── MyParcelsPage.jsx
```

---

## Installation Instructions

### 1. Environment Variables
Copy `.env.example` values into `backend/.env` and `frontend/.env`:

**`backend/.env`:**
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=your_super_secret_jwt_key_change_this
```

**`frontend/.env`:**
```env
VITE_API_URL=http://localhost:5000/api/v1
```

### 2. Install Dependencies
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

## MongoDB Setup & Seeding

1. Start MongoDB locally (`mongod` on `127.0.0.1:27017`) **or** set `MONGO_URI` in `backend/.env` to a MongoDB Atlas connection string.
2. Run the seed script from `backend/`:
```bash
cd backend
npm run seed
```
This seeds:
- **4 Hubs** (3 operational: Ahmedabad Central Hub, Surat Express Hub, Vadodara North Hub; 1 non-operational: Rajkot Maintenance Hub).
- **Demo Customer:** `krish@swiftparcel.com` / `password123` (role: `customer`)
- **Demo Agent:** `agent@swiftparcel.com` / `password123` (role: `agent`)

---

## Run Commands

**Backend (runs on `http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Frontend (runs on `http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

---

## API Endpoints

| Method | Endpoint | Auth / Role | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register customer (always assigns `customer` role) | `201`, `400`, `409` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1h JWT | `200`, `400`, `401` |
| `GET` | `/api/v1/hubs` | Public | List all hubs (`node-cache` 60s TTL, `X-Cache` header) | `200` |
| `PATCH` | `/api/v1/hubs/:id` | JWT + `agent` | Update hub & invalidate `all_hubs` cache | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/api/v1/parcels` | JWT (`customer`/`agent`) | Book parcel, compute charge, emit `parcel-booked` | `201`, `400`, `401`, `404` |
| `GET` | `/api/v1/parcels/my` | JWT | List authenticated user's parcels (`originHubId` populated) | `200`, `401` |
| `GET` | `/api/v1/parcels` | JWT + `agent` | List all parcels for Agent Panel status management | `200`, `401`, `403` |
| `PATCH` | `/api/v1/parcels/:id/cancel` | JWT (owner only) | Cancel parcel if status is `Booked` | `200`, `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/api/v1/parcels/:id/status` | JWT + `agent` | Advance parcel status forward-only | `200`, `400`, `401`, `403`, `404`, `409` |

**Charge Formula:**
$$\text{charge} = \text{round}\big((50 + 20 \times \text{weightKg}) \times (\text{isExpress} ? 1.5 : 1)\big)$$

---

## Richardson Maturity Model (RMM) Level

This API implements **Richardson Maturity Model Level 2**:
- **Level 0 (Swamp of POX):** Single URI with one HTTP method (usually `POST`). *Not used.*
- **Level 1 (Resources):** Distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/auth`).
- **Level 2 (HTTP Verbs & Status Codes):** Uses proper HTTP methods (`GET` for reads, `POST` for creation, `PATCH` for partial state updates like `/cancel`, `/status`, and `/hubs/:id`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).
- **Level 3 (HATEOAS):** Would include hypermedia `_links` in every JSON response telling clients which transitions (e.g., `cancel`, `updateStatus`) are currently available. Since our endpoints return data without hypermedia links, the API is **Level 2**.

---

## Bundle Size Comparison (Before vs. After Lazy Loading)

Measured using `npm run build` (`vite build`) in `/frontend`:

| Build Mode | Main JS Bundle (`index-*.js`) | Lazy `AgentPanel` Chunk | CSS Bundle |
| :--- | :--- | :--- | :--- |
| **Before Lazy Loading** (eager import) | `180.87 kB` (gzip: `58.15 kB`) | `0 kB` (bundled in main) | `4.57 kB` (gzip: `1.50 kB`) |
| **After Lazy Loading** (`React.lazy` + `Suspense`) | `178.48 kB` (gzip: `57.90 kB`) | `3.67 kB` (gzip: `1.37 kB`) | `4.57 kB` (gzip: `1.50 kB`) |

---

## Capturing Slow 3G Network Evidence

1. Start both backend (`npm run dev`) and frontend (`npm run dev`).
2. Open Chrome and press `F12` to open **DevTools** -> **Network** tab.
3. Check **Disable cache** and set the throttling dropdown from **No throttling** to **Slow 3G**.
4. Log in as a **customer** and navigate to `/my-parcels` — observe that `AgentPanel-*.js` is **not** downloaded.
5. Log in as an **agent** (`agent@swiftparcel.com`) and navigate to `/agent` — observe the `Suspense` fallback (`Loading Agent Panel...`) while the separate `AgentPanel-*.js` chunk is fetched on demand over Slow 3G.

---

## Cache MISS / HIT Timing Table (`GET /api/v1/hubs`)

Test in Postman by sending 3 requests that trigger a cache **MISS** (e.g., first request, then after `PATCH /api/v1/hubs/:id` invalidation, or after 60s TTL expiry) and 3 consecutive **HIT** requests within 60 seconds. Check the `X-Cache` response header and record the actual Postman response times below:

| Request # | `X-Cache` Header | Response Time (ms) | Notes |
| :--- | :--- | :--- | :--- |
| 1 | `MISS` | *(record after running against MongoDB)* | Cold cache -> queries MongoDB |
| 2 | `MISS` | *(record after running against MongoDB)* | After `PATCH /api/v1/hubs/:id` invalidation |
| 3 | `MISS` | *(record after running against MongoDB)* | After `PATCH /api/v1/hubs/:id` or 60s TTL |
| **MISS Average** | — | *(compute average)* | — |
| 4 | `HIT` | *(record after running against MongoDB)* | Served from `node-cache` |
| 5 | `HIT` | *(record after running against MongoDB)* | Served from `node-cache` |
| 6 | `HIT` | *(record after running against MongoDB)* | Served from `node-cache` |
| **HIT Average** | — | *(compute average)* | — |

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Suppose we run **3 Node.js/Express backend instances** behind a round-robin load balancer:

1. **Why `node-cache` is unsuitable:**
   - `node-cache` stores data in **local process memory** of each individual Node.js instance.
   - If an agent sends `PATCH /api/v1/hubs/:id` to **Instance A**, only Instance A's cache is invalidated (`hubCache.del('all_hubs')`). **Instances B and C** still hold stale hub data in their local memory until their 60s TTL expires, causing inconsistent responses (`X-Cache: HIT` returning outdated `isOperational` status).
   - **Replacement:** Use a **shared external cache like Redis**. All 3 instances read/write/invalidate the same Redis key, ensuring immediate cache consistency across all instances.

2. **Why in-process `EventEmitter` is unsuitable:**
   - `EventEmitter` only dispatches events inside the **same Node.js process**.
   - If the instance crashes or restarts right after saving a parcel but before the 2-second SMS notification finishes, the in-memory event is **permanently lost**.
   - Also, background jobs cannot be distributed across worker processes, and heavy listeners block the same Node.js event loop serving HTTP traffic.
   - **Replacement:** Use a **durable message queue / broker** such as **Redis + BullMQ**, **RabbitMQ**, or **Apache Kafka**. The API publishes a `parcel-booked` job to the queue and responds immediately; separate worker processes consume jobs reliably with retries, dead-letter queues, and horizontal scaling.

---

## Final Evidence Checklist

- [ ] **MyParcelsPage:** Screenshot showing customer parcels, status badges, Express tag, client-side filter buttons, and conditional Cancel button.
- [ ] **Successful POST request:** Postman screenshot of `POST /api/v1/parcels` returning `201 Created` with generated `trackingId` and calculated `charge`.
- [ ] **400 or 409 error response:** Postman screenshot of `400` (e.g., booking with non-operational Rajkot hub or invalid weight) or `409` (duplicate email on register / invalid parcel status transition).
- [ ] **Lazy loading build output:** Terminal screenshot of `vite build` showing `AgentPanel-*.js` split into its own chunk (`3.67 kB`).
- [ ] **Slow 3G Network tab:** Chrome DevTools Network tab screenshot showing `AgentPanel-*.js` fetched only when `/agent` is opened under Slow 3G.
- [ ] **Cache MISS and HIT:** Postman screenshots showing `X-Cache: MISS` and `X-Cache: HIT` headers on `GET /api/v1/hubs`.
- [ ] **Asynchronous notification logs:** Backend terminal screenshot showing `POST /api/v1/parcels` responding immediately while `[NOTIFY] start` and `[NOTIFY] done` appear 2 seconds apart.
- [ ] **MongoDB saved Parcel document:** MongoDB Compass / `mongosh` screenshot showing the saved `Parcel` document with `trackingId`, `customerId`, `originHubId`, `charge`, `status`, and timestamps.
