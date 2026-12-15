# Database Schema (MongoDB / Mongoose)

Mongoose model files are the source of truth: [`backend/models/`](../backend/models).
Collections are created automatically on first write; `npm run seed` builds the unique indexes and inserts demo data.

## Relationships

```
users 1 ──── * products        (products.createdBy  -> users._id)
users 1 ──── * orders          (orders.createdBy    -> users._id)
orders * ──── * products       (orders.items[].productID -> products._id)
products 1 ── * notifications  (notifications.productID -> products._id)
```

## users

| Field     | Type     | Rules                                  |
|-----------|----------|----------------------------------------|
| _id       | ObjectId |                                        |
| username  | String   | required, min 3 chars                  |
| email     | String   | required, **unique**, lowercase        |
| password  | String   | bcrypt hash, never returned by the API |
| role      | String   | enum `admin` / `employee`, default `employee` |
| createdAt / updatedAt | Date | timestamps                   |

## products

| Field             | Type     | Rules                                       |
|-------------------|----------|---------------------------------------------|
| _id               | ObjectId |                                             |
| name              | String   | required, indexed                           |
| sku               | String   | required, **unique**, stored uppercase      |
| category          | String   | required, indexed                           |
| description       | String   | optional                                    |
| price             | Number   | required, >= 0                              |
| quantity          | Number   | required, integer >= 0 (stock on hand)      |
| lowStockThreshold | Number   | default 10; `quantity <= threshold` = low stock |
| createdBy         | ObjectId | ref `user`                                  |
| createdAt / updatedAt | Date | timestamps                               |

## orders

| Field          | Type     | Rules                                                  |
|----------------|----------|--------------------------------------------------------|
| _id            | ObjectId |                                                        |
| orderNumber    | String   | **unique**, e.g. `ORD-1734250000000-4821`              |
| customerName   | String   | required                                               |
| customerEmail  | String   | optional                                               |
| items          | [OrderItem] | required, at least 1                                |
| totalAmount    | Number   | calculated on the server: sum of item subtotals        |
| status         | String   | enum `pending` / `completed` / `cancelled`, indexed    |
| createdBy      | ObjectId | ref `user`                                             |
| createdByName  | String   |                                                        |
| statusHistory  | [StatusHistory] | every status change, for a complete order history |
| createdAt / updatedAt | Date | timestamps                                       |

**OrderItem** (embedded, a snapshot of the product taken at order time, so later price changes don't alter old orders)

| Field     | Type     |
|-----------|----------|
| productID | ObjectId (ref `product`) |
| name      | String   |
| sku       | String   |
| price     | Number   |
| quantity  | Number (>= 1) |
| subtotal  | Number (price × quantity) |

**StatusHistory** (embedded)

| Field     | Type     |
|-----------|----------|
| status    | String   |
| changedBy | ObjectId (ref `user`) |
| username  | String   |
| note      | String   |
| date      | Date     |

### Order lifecycle

```
            create (stock deducted)
                 │
                 ▼
             pending ──── complete ───► completed
                 │
                 └──── cancel (stock restored) ───► cancelled
```

Only `pending` orders can be completed or cancelled.

## notifications

| Field     | Type     | Rules                                |
|-----------|----------|--------------------------------------|
| productID | ObjectId | ref `product`                        |
| sku       | String   |                                      |
| message   | String   | e.g. `Low stock: USB-C Cable (ELEC-003) has only 4 left` |
| quantity  | Number   | stock at the time of the alert       |
| isRead    | Boolean  | default false                        |
| createdAt / updatedAt | Date | timestamps                   |
