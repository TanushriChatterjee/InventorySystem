# Architecture & Design Decisions

## 1. Multi-Tenant Architecture
**Approach: Row-Level Isolation (Shared Database, Shared Schema)**

**Decision:**
I have chosen a **Row-Level Isolation** strategy where every document in the database will have a `tenantId` field. This `tenantId` is derived from the authenticated user's session (JWT token). Middleware will automatically inject this `tenantId` into queries to ensure data isolation.

**Pros:**
- **Cost-Effective**: Single database instance reduces infrastructure costs.
- **Easy Maintenance**: Schema updates are applied once for all tenants.
- **Scalability**: Easier to scale horizontally at the application layer.

**Cons:**
- **Data Leak Risk**: Developer error in query construction could potentially leak data (mitigated by strict middleware usage).
- **Backup Complexity**: Restoring data for a single tenant is harder compared to separate DBs.

**Why:**
For a SaaS MVP/assignment, this strikes the best balance between complexity and functionality. Separate DBs per tenant is overkill for an assignment and adds significant DevOps overhead.

## 2. Data Modeling

### Product & Variants
**Decision:**
I will use a **Normalized Model**:
- **Products Collection**: Stores generic info (Name, Description, Base Price, Category, SupplierId, TenantId).
- **Variants Collection**: Stores specific SKU info (Size, Color, StockQuantity, SkuCode, TenantId, ProductId).

**Why:**
This prevents document bloat if a product has many variants. It also allows specific tracking of stock at the variant level, which is a core requirement.

### Stock & Movements
- **StockMovements Collection**: An append-only ledger tracking every change (Type: 'SALE', 'PURCHASE', 'ADJUSTMENT', Quantity, VariantId, Timestamp, TenantId).
- **Stock Quantity**: Cached on the `Variant` document for fast read access, but updated transactionally with `StockMovements`.

## 3. Concurrency Handling
**Solution:** Optimistic Concurrency Control using MongoDB `findOneAndUpdate`.

**Implementation:**
**Problem:** Two users ordering the last item simultaneously.
**Solution:** Optimistic Concurrency Control using MongoDB `findOneAndUpdate` and MongoDB Transactions (when running on a replica set).

**Implementation:**
- For each order, the backend uses `findOneAndUpdate` with a condition that checks `stock >= requested quantity` and decrements stock atomically. If the update fails (returns null), the order is rejected due to insufficient stock.
- All stock changes, order creation, and stock movement logs are wrapped in a MongoDB transaction to ensure atomicity and data integrity. If any step fails, the transaction is aborted.
- This prevents negative stock and ensures that concurrent orders cannot oversell inventory.

**Why:**
This approach is robust for SaaS MVPs and leverages MongoDB's native atomic operations and transactions for data integrity.

## 4. Performance Optimization

**Indexing:**
- All major collections (Products, Variants, Orders, StockMovements, Suppliers) are indexed by `tenantId` and other frequently queried fields (e.g., SKU, productId, createdAt).
- Compound indexes are used for queries involving multiple fields (e.g., `orderNumber` + `tenantId`).

**Aggregation & Pagination:**
- Dashboard analytics use MongoDB aggregation pipelines for efficient computation (e.g., top sellers, stock movement graphs).
- Pagination is implemented for product/variant lists to ensure fast load times even with 10,000+ products.

**Caching:**
- Stock quantity is cached on the Variant document for fast reads, but always updated transactionally with StockMovements.

**Frontend Optimization:**
- API endpoints are designed to return only necessary fields (projection) to minimize payload size.
- Real-time updates (Socket.io) are used for instant UI refreshes on stock/order changes.

## 5. Scalability & Trade-offs

**Scalability:**
- Row-level isolation allows horizontal scaling at the application layer (multiple Node.js instances behind a load balancer).
- MongoDB can be sharded for larger scale, but for MVP/assignment, a single replica set is sufficient.

**Trade-offs:**
- Row-level isolation is cost-effective and simple for MVPs, but increases risk of accidental data leaks if queries are not properly scoped by tenantId. This is mitigated by strict middleware and code reviews.
- Separate DBs per tenant would offer stronger isolation and easier per-tenant backup/restore, but at the cost of higher DevOps complexity and resource usage.
- Using transactions requires MongoDB to run as a replica set, which adds a small setup overhead for local development.

**Why:**
The chosen architecture balances development speed, cost, and data safety for a SaaS MVP, while remaining extensible for future scale.
When placing an order, we will decrement stock **only if** the current stock is greater than or equal to the requested amount.
```javascript
const updatedVariant = await Variant.findOneAndUpdate(
  { _id: variantId, stock: { $gte: quantity } },
  { $inc: { stock: -quantity } },
  { new: true, session }
);
if (!updatedVariant) throw new Error("Insufficient stock");
```
This atomic operation prevents race conditions without needing complex locking mechanisms.

## 4. Smart Stock Alerts
**Logic:**
Alert if: `(CurrentStock + PendingIncomingStock) <= LowStockThreshold`.
- **PendingIncomingStock**: Sum of quantities in `PurchaseOrders` with status `Confirmed` (not yet `Received`).
- This calculation will be performed via a MongoDB Aggregation Pipeline for the Dashboard to ensure performance (< 2s).

## 5. Technology Stack Summary
- **Backend**: Node.js, Express
- **Database**: MongoDB (Mongoose)
- **Frontend**: React (Vite), Tailwind CSS, React Query (for state management and caching), Socket.io (for real-time updates)
