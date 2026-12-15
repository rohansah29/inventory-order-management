# Inventory & Order Management System

A warehouse inventory and order management app built with the MERN stack.

**Live demo**
- Frontend: https://inventory-order-management-fd.netlify.app
- Backend API: https://inventory-order-management-backend-7crv.onrender.com
- Demo login: `admin@inventory.com` / `admin123` (admin) · `employee@inventory.com` / `employee123` (employee)

> The backend is on Render's free plan and sleeps after 15 minutes idle, so the first request can take 30–50 seconds.

- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT, bcryptjs
- **Frontend:** React (Vite), Redux + redux-thunk, React Router, axios, plain CSS

## Features

| Module | What it does |
|---|---|
| Auth & roles | Register/login, passwords hashed with bcrypt, JWT. Two roles: **admin** and **employee**. Only admins can create, update or delete products. Employees can view products and create orders. |
| Inventory | Product CRUD, unique SKU, pagination, search (name/SKU), category filter, low-stock filter, request validation. |
| Low-stock alerts | Whenever stock drops to or below a product's `lowStockThreshold`, a notification is created (shown under the 🔔 icon in the navbar and logged on the server). |
| Orders | Multi-product orders, total calculated on the server, stock check and deduction inside a **transaction**, cancellation restores stock, full status history. |
| Dashboard | Total products, total/pending/completed orders, low-stock products, total revenue, recent orders. |

## Project structure

```
inventory-order-management/
├── backend/
│   ├── config/db.js                  # mongoose connection
│   ├── models/                       # userModel, productModel, orderModel, notificationModel
│   ├── routes/                       # user, product, order, dashboard, notification routers
│   ├── middlewares/                  # auth (JWT), role (admin/employee), validate
│   ├── validators/                   # request body validation rules
│   ├── utils/                        # lowStock notifier, AppError
│   ├── seed.js                       # demo users + products
│   ├── index.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/               # Navbar, PrivateRoute, Pagination, Toast
│   │   ├── pages/                    # Login, Signup, Dashboard, Products, ProductForm, CreateOrder, Orders
│   │   ├── redux/                    # store, actionType, user/product/order actions + reducers
│   │   ├── routes/AllRoutes.jsx
│   │   └── styles/                   # plain CSS
│   └── .env.example
└── docs/
    ├── DATABASE_SCHEMA.md
    ├── Inventory-API.postman_collection.json
    └── screenshots/
```

## Setup

### Prerequisites
- Node.js 18+
- MongoDB **with replica set support** (required for transactions). The easiest option is a free **MongoDB Atlas** cluster. A standalone local `mongod` does **not** support transactions. If you want to run locally, start it as a single-node replica set:
  ```bash
  mongod --replSet rs0 --dbpath <path>
  mongosh --eval "rs.initiate()"
  # mongoURL=mongodb://127.0.0.1:27017/inventoryDB?replicaSet=rs0
  ```

### Backend
```bash
cd backend
cp .env.example .env        # then fill in mongoURL, JWT_SECRET, ADMIN_KEY
npm install
npm run seed                # creates demo users + 8 products + indexes
npm run server              # or: npm start  -> http://localhost:8080
```

### Frontend
```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:8080
npm install
npm run dev                 # http://localhost:5173
```

> **npm 11+ note:** newer npm versions block package install scripts by default. `esbuild` (used by Vite) is already approved in `frontend/package.json` via `allowScripts`. If `vite` still fails to start, run `npm install-scripts approve esbuild && npm rebuild esbuild`.

### Demo accounts (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@inventory.com | admin123 |
| Employee | employee@inventory.com | employee123 |

New users register as **employee** by default. To register an **admin**, choose the Admin role and enter the `ADMIN_KEY` from the backend `.env`. This stops anyone from making themselves an admin.

## Environment variables

**backend/.env**

| Key | Description |
|---|---|
| `PORT` | API port (default 8080) |
| `mongoURL` | MongoDB connection string (replica set / Atlas) |
| `JWT_SECRET` | secret used to sign JWTs |
| `ADMIN_KEY` | key required to register an admin |

**frontend/.env**

| Key | Description |
|---|---|
| `VITE_API_URL` | backend URL |

## API reference

All routes except `/users/*` need the header `Authorization: Bearer <token>`.
A Postman collection is in [`docs/Inventory-API.postman_collection.json`](docs/Inventory-API.postman_collection.json). Its login requests save the token into a collection variable automatically.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/users/register` | public | `{username, email, password, role?, adminKey?}` |
| POST | `/users/login` | public | `{email, password}` → `{token, user}` |
| GET | `/products?page=&limit=&search=&category=&lowStock=true` | any | paginated list |
| GET | `/products/categories` | any | distinct categories |
| GET | `/products/:id` | any | single product |
| POST | `/products` | admin | `{name, sku, category, price, quantity, lowStockThreshold?, description?}` |
| POST | `/products/bulk` | admin | `{products:[...]}`, up to 1000 at once, all-or-nothing (row-wise errors) |
| PATCH | `/products/:id/restock` | admin | `{quantity: 50}` adds to current stock (atomic `$inc`) |
| PATCH | `/products/:id` | admin | any subset of the fields above |
| DELETE | `/products/:id` | admin | blocked if the product is in a pending order |
| POST | `/orders` | admin, employee | `{customerName, customerEmail?, items:[{productID, quantity}]}` |
| GET | `/orders?page=&limit=&status=&search=` | any | paginated order history |
| GET | `/orders/:id` | any | order with full status history |
| PATCH | `/orders/:id/status` | admin, employee | `{status: "completed" \| "cancelled", note?}` |
| GET | `/dashboard/summary` | any | counts + revenue |
| GET | `/dashboard/low-stock` | any | products at/below threshold |
| GET | `/dashboard/recent-orders` | any | latest 5 orders |
| GET | `/notifications` | any | low-stock alerts + unread count |
| PATCH | `/notifications/read-all` | any | mark all as read |
| PATCH | `/notifications/:id/read` | any | mark one as read |

### Status codes used
`200` OK · `201` created · `400` validation failed (`{error, details:[...]}`) · `401` not logged in / bad token · `403` wrong role · `404` not found · `409` conflict (duplicate SKU/email, insufficient stock, order not pending) · `500` server error

**Revenue** counts **completed** orders only, because a pending order can still be cancelled.

---

## How database transactions & concurrent orders are handled

Code: [`backend/routes/order.routes.js`](backend/routes/order.routes.js)

### 1. One transaction per order
Creating an order runs inside a MongoDB multi-document transaction (`session.withTransaction`):

```
start transaction
  for each product in the order:
      atomically deduct stock  (only if enough stock exists)
      if not enough -> record the shortage
  if any shortage -> throw  => transaction ABORTED, every deduction rolled back
  insert the order document
commit  => stock deductions + order become visible together
```

Take the scenario from the brief: A × 5, B × 3, C × 10, with only 6 of C in stock.
- A and B are deducted inside the transaction. C fails the stock check.
- The error aborts the transaction, so A's and B's deductions are rolled back and no order document is written.
- The API returns **409**:
  ```json
  {
    "error": "Insufficient stock. Order was not placed.",
    "details": ["Product C (C-1): requested 10, available 6"]
  }
  ```
  Every short product is listed, not only the first one.

### 2. Atomic "check and deduct" (no race conditions)
Stock is never read first and then written in a separate step, which is the classic lost-update bug. The check and the deduction happen in one atomic operation:

```js
ProductModel.findOneAndUpdate(
  { _id: productID, quantity: { $gte: qty } },   // condition
  { $inc: { quantity: -qty } },                  // deduction
  { new: true, session }
)
```

If two orders compete for the last units, MongoDB applies the updates one at a time on that document. The second update no longer matches `quantity >= qty`, returns `null`, and that order is rejected. Stock can **never go negative**.

### 3. Write conflicts are retried
When two transactions touch the same product at the same time, MongoDB raises a `TransientTransactionError` (write conflict) for one of them. `session.withTransaction()` retries the whole callback automatically, so the retried order re-checks stock against the latest committed value.

**Tested:** 10 orders for 1 unit each were sent in parallel against a product with stock 6. Exactly 6 succeeded, 4 were rejected with 409, and the final stock was 0.

### 4. Cancellation is also transactional and idempotent
Cancelling flips the status `pending → cancelled` with a guarded atomic update (`{ _id, status: "pending" }`) and restores every item's stock, all in one transaction. A second (or concurrent) cancel request no longer matches `status: "pending"`, so stock can't be restored twice. Completed or cancelled orders can't be cancelled.

### 5. Other consistency guards
- **Duplicate SKU:** checked before insert/update, and also enforced by a **unique index**, which catches two simultaneous creates (Mongo error `11000` → 409).
- **Prices come from the database, not the client.** The total is calculated on the server from the product prices inside the transaction, and each item stores a price snapshot.
- **Duplicate order lines** for the same product are merged before the stock check, so one product can't bypass the check by appearing twice.
- **Low-stock notifications** fire only **after** the commit, so an aborted order never creates a false alert.
- A product that is part of a **pending** order can't be deleted, because a later cancel would have nowhere to restore stock to.

---

## Screenshots / demo
Put screenshots or the demo video link in [`docs/screenshots/`](docs/screenshots/).

| Page | File |
|---|---|
| Login | `docs/screenshots/login.png` |
| Dashboard | `docs/screenshots/dashboard.png` |
| Products | `docs/screenshots/products.png` |
| Add/Edit product | `docs/screenshots/product-form.png` |
| Create order (insufficient stock error) | `docs/screenshots/create-order.png` |
| Orders + history | `docs/screenshots/orders.png` |
