# Multi-Tenant Inventory SaaS

A comprehensive Inventory Management System with multi-tenancy support, built for the Deepmind Assignment.

## Overall Flow

This system is designed for multiple businesses (tenants) to manage their inventory, suppliers, and orders independently, with strict data isolation. Here’s how the flow works:

1. **Authentication & Multi-Tenancy**
   - Users log in with email/password and are assigned a role (Owner, Manager, Staff) within a tenant (business).
   - All data access is scoped by tenantId, ensuring strict data isolation.

2. **Inventory Management**
   - Products are created per tenant, each with one or more variants (e.g., T-shirt: Red/XL).
   - Each variant tracks its own stock, SKU, and pricing.
   - All stock changes (sales, purchases, adjustments) are logged in StockMovement for audit/history.

3. **Order Processing**
   - Only Owners and Managers can place new orders (POS) for their tenant.
   - Orders are saved and stock is updated atomically.
   - All users (Owner, Manager, Staff) of a tenant can view the order history for their business.

4. **Suppliers & Purchase Orders**
   - Tenants manage their own suppliers and purchase orders (POs).
   - Only Owners and Managers can create suppliers and POs; Staff can view them.
   - Receiving a PO updates stock and logs the movement.

5. **Dashboard & Analytics**
   - Dashboard shows inventory value, low-stock alerts (considering pending POs), top sellers, and stock movement graphs.
   - Real-time updates via Socket.io keep the UI in sync.

6. **Role-Based UI**
   - **Owner/Manager:** Can add/edit products, suppliers, POs, and place orders.
   - **Staff:** Can only view inventory, suppliers, and order history.

7. **Data Isolation**
   - No user can see or affect data from another tenant/business.

This ensures each business manages its own inventory, suppliers, and orders independently, with robust data isolation and real-world inventory logic.

## Features
- **Multi-Tenant Architecture**: Data isolation using `tenantId`.
- **Dashboard**: Real-time analytics, stock movement graphs, and top sellers.
- **Inventory**: Product variants, SKU tracking (mocked frontend for demo).
- **Smart Alerts**: Low stock warnings considering pending purchase orders.
- **Security**: JWT Authentication, Role-Based Access Control (RBAC).

## Tech Stack
- **Frontend**: React, Vite, Recharts, Lucide React
- **Backend**: Node.js, Express, MongoDB, Mongoose
- **Real-time**: Socket.io (Setup in backend)

## Setup Instructions

1. **Prerequisites**
   - Node.js (v18+)
   - MongoDB (Local or Atlas)

2. **Installation**
   ```bash
   # Install backend dependencies
   cd backend
   npm install

   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

3. **Environment Setup**
   - Backend: `.env` is already configured for local dev (Port 7000).
   - Frontend: `vite.config.js` proxies `/api` to `localhost:7000`.

4. **Seeding Data**
   Run the seed script to populate tenants and initial data:
   ```bash
   node backend/seed.js
   ```
   **Credentials:**
   - **Tenant A (TechStore)**: `alice@techstore.com` / `password123`
   - **Tenant B (FashionHub)**: `dave@fashionhub.com` / `password123`

5. **Running the App**
    - Backend: `cd backend && npm run dev`
    - Frontend: `cd frontend && npm run dev`

## Architecture
See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed design decisions.
### MongoDB Replica Set (Required for Transactions)

MongoDB transactions require your database to run as a replica set—even for local development. Follow these steps to set up a single-node replica set on Windows:

1. **Stop any running MongoDB instance.**
2. **Create a folder for your database files (if not already):**
   ```powershell
   mkdir C:\data\db
   ```
3. **Start MongoDB as a replica set:**
   ```powershell
   mongod --dbpath C:\data\db --replSet rs0
   ```
4. **Open a new terminal and initialize the replica set:**
   ```powershell
   mongosh
   > rs.initiate()
   ```
5. **You can now start your backend server.**

> **Note:** If you use MongoDB Atlas, replica set is enabled by default.
