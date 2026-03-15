# CustomerManager — Simple Edition

## File structure

```
ZAD/
├── backend/
│   ├── api.ts              ← Express server, all 7 endpoints, seeder, middleware
│   ├── schema.sql          ← table definition + indexes (applied at boot)
│   ├── customers.db        ← SQLite database (auto-created on first run, 100k rows)
│   ├── package.json        ← dependencies (express, sql.js, ts-node, typescript)
│   ├── package-lock.json   ← locked dependency versions
│   ├── tsconfig.json       ← TypeScript compiler config
│   └── node_modules/       ← installed packages
├── frontend/
│   ├── index.html          ← entire UI, zero build step
│   └── index.css           ← extracted styles (linked in index.html)
├── README.md               ← this file
└── .vscode/                ← VSCode settings
```

---

## Backend setup

**Requirements:** Node.js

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
- Displays all 7 endpoints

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

---

## API endpoints

| Method | Route                            | Description                          |
|--------|----------------------------------|--------------------------------------|
| GET    | `/api/customers`                 | Paginated list, filtering, sorting   |
| GET    | `/api/customers/stats`           | Totals + top 5 cities                |
| GET    | `/api/customers/:id`             | Single customer                      |
| POST   | `/api/customers`                 | Create customer                      |
| PUT    | `/api/customers/:id`             | Update customer                      |
| DELETE | `/api/customers/:id`             | Soft delete (is_active = 0)          |
| POST   | `/api/customers/bulk-deactivate` | Bulk deactivate up to 1000 IDs       |

### Filter params for GET /api/customers

| Param       | Example          | Notes               |
|-------------|------------------|---------------------|
| pageNumber  | `1`              | default 1           |
| pageSize    | `20`             | max 100             |
| name        | `john`           | searches full name  |
| country     | `United States`  | exact match         |
| city        | `New York`       | partial match       |
| isActive    | `true`           | `true` or `false`   |
| sortBy      | `firstName`      | firstName, lastName, email, city, createdAt |
| sortDir     | `desc`           | `asc` or `desc`     |
