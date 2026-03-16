# CustomerManager — Service Layer Architecture

## File structure

```
ZAD/
├── backend/
│   ├── api.ts                          ← Express server, middleware, database setup
│   ├── schema.sql                      ← table definitions + indexes
│   ├── customers.db                    ← SQLite database (100k rows seed)
│   ├── package.json                    ← dependencies
│   ├── tsconfig.json                   ← TypeScript config
│   ├── API endpoints/                  ← Controller layer (thin routes)
│   │   ├── get-customers-list.ts       ← GET /api/customers (pagination, filtering, sorting)
│   │   ├── get-customers-stats.ts      ← GET /api/customers/stats
│   │   ├── get-customer-by-id.ts       ← GET /api/customers/:id
│   │   ├── post-customer.ts            ← POST /api/customers
│   │   ├── put-customer.ts             ← PUT /api/customers/:id
│   │   ├── delete-customer.ts          ← DELETE /api/customers/:id (soft delete)
│   │   └── post-bulk-deactivate.ts     ← POST /api/customers/bulk-deactivate
│   ├── services/                       ← Service/Business logic layer
│   │   ├── getCustomersListService.ts  ← Pagination, filtering, sorting logic
│   │   ├── getCustomersStatsService.ts ← Statistics queries
│   │   ├── getCustomerByIdService.ts   ← Single customer retrieval
│   │   ├── createCustomerService.ts    ← Customer creation + validation
│   │   ├── updateCustomerService.ts    ← Customer update + validation
│   │   ├── deleteCustomerService.ts    ← Soft delete logic
│   │   └── bulkDeactivateService.ts    ← Bulk deactivation logic
│   └── node_modules/                   ← installed packages
├── frontend/
│   ├── index.html                      ← entire UI, zero build step
│   └── index.css                       ← extracted styles
├── README.md                           ← this file
└── .vscode/                            ← VSCode settings
```

---

## Backend setup

**Requirements:** Node.js (v18+)

```bash
cd backend
npm install
node --loader ts-node/esm api.ts
```

API starts at **http://localhost:3000**.

**On first run:**
- Creates `customers.db` (SQLite via sql.js)
- Applies `schema.sql` schema
- Seeds **100,000 rows** (~24 seconds)
- Initializes all 7 API endpoints
- Sets up middleware (logging, error handling, CORS)

**Subsequent runs:** Skips seeding, loads existing database instantly.

---

## Frontend setup

No build step needed. After starting the backend, open:

```
frontend/index.html
```

in your browser (or drag/drop into browser). The UI connects to `http://localhost:3000/api/customers` and displays all customer data with search, filter, and pagination.

**Optional:** Serve with a static server:

```bash
npx serve frontend
# opens http://localhost:3000
```