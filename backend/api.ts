import express, { Request, Response, NextFunction } from "express";
import initSqlJs, { Database as SqlJsDatabase } from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

console.log("API starting...");

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db: SqlJsDatabase;

// ── Database setup ───────────────────────────────────────────
async function initDatabase() {
  console.log("Initializing database...");
  try {
    const SQL = await initSqlJs();
    console.log("sql.js initialized");
    const dbPath = path.join(__dirname, "customers.db");
    
    // Load existing database or create new
    if (fs.existsSync(dbPath)) {
      const fileBuffer = fs.readFileSync(dbPath);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }

    // Apply schema
    const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    const statements = schema.split(";").filter(s => s.trim().length > 0);
    for (const stmt of statements) {
      try {
        db.run(stmt);
      } catch (e) {
        // Schema already exists, continue
      }
    }

    // Save database to disk
    saveDatabase();

    // Seed data
    await seedDatabase();
    console.log("Database initialized successfully");
  } catch (e) {
    console.error("Error in initDatabase:", e);
    throw e;
  }
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(path.join(__dirname, "customers.db"), buffer);
}

// ── Seed data ────────────────────────────────────────────────
const FIRST_NAMES = [
  "James","Mary","John","Patricia","Robert","Jennifer","Michael","Linda",
  "William","Barbara","David","Elizabeth","Richard","Susan","Joseph","Jessica",
  "Thomas","Sarah","Charles","Karen","Christopher","Lisa","Daniel","Nancy",
  "Matthew","Betty","Anthony","Margaret","Mark","Sandra","Donald","Ashley",
  "Steven","Dorothy","Paul","Kimberly","Andrew","Emily","Joshua","Donna",
  "Kenneth","Michelle","Kevin","Carol","Brian","Amanda","George","Melissa",
  "Timothy","Deborah","Ronald","Stephanie","Edward","Rebecca","Jason","Sharon",
  "Jeffrey","Laura","Ryan","Cynthia","Jacob","Kathleen","Gary","Amy",
  "Nicholas","Angela","Eric","Shirley","Jonathan","Anna","Stephen","Brenda",
];

const LAST_NAMES = [
  "Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis",
  "Rodriguez","Martinez","Hernandez","Lopez","Gonzalez","Wilson","Anderson","Thomas",
  "Taylor","Moore","Jackson","Martin","Lee","Perez","Thompson","White",
  "Harris","Sanchez","Clark","Ramirez","Lewis","Robinson","Walker","Young",
  "Allen","King","Wright","Scott","Torres","Nguyen","Hill","Flores",
  "Green","Adams","Nelson","Baker","Hall","Rivera","Campbell","Mitchell",
  "Carter","Roberts","Turner","Phillips","Evans","Parker","Collins","Edwards",
  "Stewart","Morris","Murphy","Cook","Rogers","Morgan","Peterson","Cooper",
  "Reed","Bailey","Bell","Gomez","Kelly","Howard","Ward","Cox",
  "Diaz","Richardson","Wood","Watson","Brooks","Bennett","Gray","James",
];

const CITIES = [
  "New York","Los Angeles","Chicago","Houston","Phoenix","Philadelphia",
  "San Antonio","San Diego","Dallas","San Jose","Austin","Jacksonville",
  "Fort Worth","Columbus","Charlotte","Indianapolis","San Francisco","Seattle",
  "Denver","Nashville","Oklahoma City","El Paso","Washington","Las Vegas",
  "Louisville","Memphis","Portland","Baltimore","Milwaukee","Albuquerque",
  "Tucson","Fresno","Sacramento","Mesa","Kansas City","Atlanta",
  "Omaha","Colorado Springs","Raleigh","Long Beach","Tampa","Minneapolis",
  "New Orleans","Arlington","Bakersfield","Anaheim","Aurora","Santa Ana",
  "Corpus Christi","Riverside","Lexington","Pittsburgh","Stockton","Cincinnati",
  "Greensboro","Toledo","Newark","Plano","Henderson","Orlando","Lincoln",
];

const COUNTRIES = [
  "United States","United States","United States","United States","United States",
  "Canada","Canada","United Kingdom","United Kingdom","Australia",
  "Germany","France","Netherlands","Sweden","Norway",
];

const DOMAINS = [
  "gmail.com","yahoo.com","outlook.com","hotmail.com","icloud.com",
  "protonmail.com","aol.com","mail.com","live.com","msn.com",
];

async function seedDatabase() {
  try {
    const countResult = db.exec("SELECT COUNT(*) as c FROM customers");
    const count = (countResult.length > 0 ? (countResult[0].values[0][0] as number) : 0) || 0;
    
    if (count > 0) {
      console.log(`  Seed skipped — ${count.toLocaleString()} rows already exist.`);
      return;
    }

    console.log("  Seeding 100 000 customers…");
    const start = Date.now();

    const TOTAL = 100_000;
    const BATCH = 2_000;
    const now = Date.now();

    for (let offset = 0; offset < TOTAL; offset += BATCH) {
      const rows = [];
      for (let i = offset; i < Math.min(offset + BATCH, TOTAL); i++) {
        const fn = FIRST_NAMES[i % FIRST_NAMES.length];
        const ln = LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length];
        const domain = DOMAINS[i % DOMAINS.length];
        const suffix = Math.floor(i / (FIRST_NAMES.length * LAST_NAMES.length));
        const email = suffix === 0
          ? `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@${domain}`
          : `${fn.toLowerCase()}.${ln.toLowerCase()}.${suffix}.${i}@${domain}`;

        const phone = `+1-${200 + (i % 800)}-${100 + (i % 900)}-${1000 + (i % 9000)}`;
        const city = CITIES[i % CITIES.length];
        const country = COUNTRIES[i % COUNTRIES.length];
        const isActive = i % 10 === 0 ? 0 : 1;
        const createdAt = new Date(now - (TOTAL - i) * 86_400_000).toISOString();

        rows.push([fn, ln, email, phone, city, country, isActive, createdAt]);
      }

      // Insert rows
      const stmt = db.prepare(`
        INSERT INTO customers (first_name, last_name, email, phone, city, country, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const row of rows) {
        stmt.bind(row);
        stmt.step();
        stmt.reset();
      }
      stmt.free();

      saveDatabase();
    }

    console.log(`  Seeded 100 000 rows in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  } catch (e) {
    console.log("  Seed skipped — error or already exists");
  }
}

// ── Express app ──────────────────────────────────────────────
const app = express();
app.use(express.json());

// CORS — allow the Angular dev server
app.use((_req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (_req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// ── Request logging middleware ────────────────────────────────
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - start}ms)`
    );
  });
  next();
});

// ── Helpers ───────────────────────────────────────────────────
function toCustomer(row: Record<string, unknown>) {
  return {
    id:             row.id,
    firstName:      row.first_name,
    lastName:       row.last_name,
    email:          row.email,
    phone:          row.phone,
    city:           row.city,
    country:        row.country,
    isActive:       row.is_active === 1,
    createdAt:      row.created_at,
    lastModifiedAt: row.last_modified_at ?? null,
  };
}

// ── Routes ────────────────────────────────────────────────────

// GET /api/customers  — paginated list with filtering & sorting
app.get("/api/customers", (req: Request, res: Response) => {
  try {
    const pageNumber = Math.max(1, parseInt(req.query.pageNumber as string) || 1);
    const pageSize   = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 20));
    const name       = (req.query.name    as string | undefined)?.trim();
    const city       = (req.query.city    as string | undefined)?.trim();
    const country    = (req.query.country as string | undefined)?.trim();
    const isActiveQ  = req.query.isActive as string | undefined;

    const validSortCols: Record<string, string> = {
      firstname:  "first_name",
      lastname:   "last_name",
      email:      "email",
      city:       "city",
      createdat:  "created_at",
      id:         "id",
    };
    const sortByKey  = ((req.query.sortBy as string) ?? "id").toLowerCase();
    const sortCol    = validSortCols[sortByKey] ?? "id";
    const sortDir    = (req.query.sortDir as string)?.toLowerCase() === "desc" ? "DESC" : "ASC";

    const conditions: string[] = [];
    const params: any[] = [];

    if (name) {
      conditions.push("(lower(first_name || ' ' || last_name) LIKE lower(?))");
      params.push(`%${name}%`);
    }
    if (city) {
      conditions.push("lower(city) LIKE lower(?)");
      params.push(`%${city}%`);
    }
    if (country) {
      conditions.push("lower(country) = lower(?)");
      params.push(country);
    }
    if (isActiveQ === "true"  ) { conditions.push("is_active = 1"); }
    if (isActiveQ === "false" ) { conditions.push("is_active = 0"); }

    const where  = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
    const offset = (pageNumber - 1) * pageSize;

    const countStmt = db.prepare(`SELECT COUNT(*) as c FROM customers ${where}`);
    countStmt.bind(params);
    countStmt.step();
    const total = countStmt.getAsObject().c as number;
    countStmt.free();

    const rowsStmt = db.prepare(
      `SELECT * FROM customers ${where} ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`
    );
    rowsStmt.bind([...params, pageSize, offset]);
    const rows: Record<string, unknown>[] = [];
    while (rowsStmt.step()) {
      rows.push(rowsStmt.getAsObject());
    }
    rowsStmt.free();

    res.json({
      items:      rows.map(toCustomer),
      totalCount: total,
      pageNumber,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (e) {
    res.status(500).json({ message: "Error fetching customers", error: String(e) });
  }
});

// GET /api/customers/stats
app.get("/api/customers/stats", (_req: Request, res: Response) => {
  try {
    const totalStmt = db.prepare("SELECT COUNT(*) as c FROM customers");
    totalStmt.step();
    const total = totalStmt.getAsObject().c as number;
    totalStmt.free();

    const activeStmt = db.prepare("SELECT COUNT(*) as c FROM customers WHERE is_active = 1");
    activeStmt.step();
    const active = activeStmt.getAsObject().c as number;
    activeStmt.free();

    const citiesStmt = db.prepare(`
      SELECT city, COUNT(*) as count
      FROM customers
      GROUP BY city
      ORDER BY count DESC
      LIMIT 5
    `);
    const topCities: { city: string; count: number }[] = [];
    while (citiesStmt.step()) {
      topCities.push(citiesStmt.getAsObject() as any);
    }
    citiesStmt.free();

    res.json({
      totalCount:   total,
      activeCount:  active,
      inactiveCount: total - active,
      topCities,
    });
  } catch (e) {
    res.status(500).json({ message: "Error fetching stats", error: String(e) });
  }
});

// GET /api/customers/:id
app.get("/api/customers/:id", (req: Request, res: Response) => {
  try {
    const stmt = db.prepare("SELECT * FROM customers WHERE id = ?");
    stmt.bind([parseInt(req.params.id)]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      res.json(toCustomer(row));
    } else {
      stmt.free();
      res.status(404).json({ message: `Customer ${req.params.id} not found.` });
    }
  } catch (e) {
    res.status(500).json({ message: "Error fetching customer", error: String(e) });
  }
});

// POST /api/customers
app.post("/api/customers", (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, phone, city, country } = req.body;

    if (!firstName || firstName.trim().length < 2)
      return res.status(400).json({ message: "First name must be at least 2 characters." });
    if (!lastName || lastName.trim().length < 2)
      return res.status(400).json({ message: "Last name must be at least 2 characters." });
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ message: "A valid email is required." });
    if (!city || !country)
      return res.status(400).json({ message: "City and country are required." });

    const checkStmt = db.prepare("SELECT id FROM customers WHERE lower(email) = lower(?)");
    checkStmt.bind([email.toLowerCase()]);
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(409).json({ message: `Email '${email}' is already in use.` });
    }
    checkStmt.free();

    const insertStmt = db.prepare(`
      INSERT INTO customers (first_name, last_name, email, phone, city, country, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertStmt.bind([
      firstName.trim(), lastName.trim(), email.trim().toLowerCase(),
      phone?.trim() ?? null, city.trim(), country.trim(),
      new Date().toISOString()
    ]);
    insertStmt.step();
    insertStmt.free();

    saveDatabase();

    const getStmt = db.prepare("SELECT * FROM customers ORDER BY id DESC LIMIT 1");
    getStmt.step();
    const created = getStmt.getAsObject();
    getStmt.free();

    res.status(201).json(toCustomer(created));
  } catch (e) {
    res.status(500).json({ message: "Error creating customer", error: String(e) });
  }
});

// PUT /api/customers/:id
app.put("/api/customers/:id", (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, phone, city, country, isActive } = req.body;
    const id = parseInt(req.params.id);

    if (!firstName || firstName.trim().length < 2)
      return res.status(400).json({ message: "First name must be at least 2 characters." });
    if (!lastName || lastName.trim().length < 2)
      return res.status(400).json({ message: "Last name must be at least 2 characters." });
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ message: "A valid email is required." });

    const existsStmt = db.prepare("SELECT id FROM customers WHERE id = ?");
    existsStmt.bind([id]);
    if (!existsStmt.step()) {
      existsStmt.free();
      return res.status(404).json({ message: `Customer ${id} not found.` });
    }
    existsStmt.free();

    const conflictStmt = db.prepare(
      "SELECT id FROM customers WHERE lower(email) = lower(?) AND id != ?"
    );
    conflictStmt.bind([email.toLowerCase(), id]);
    if (conflictStmt.step()) {
      conflictStmt.free();
      return res.status(409).json({ message: `Email '${email}' is already in use.` });
    }
    conflictStmt.free();

    const updateStmt = db.prepare(`
      UPDATE customers
      SET first_name = ?, last_name = ?, email = ?, phone = ?,
          city = ?, country = ?, is_active = ?, last_modified_at = ?
      WHERE id = ?
    `);
    updateStmt.bind([
      firstName.trim(), lastName.trim(), email.trim().toLowerCase(),
      phone?.trim() ?? null, city.trim(), country.trim(),
      isActive ? 1 : 0,
      new Date().toISOString(),
      id
    ]);
    updateStmt.step();
    updateStmt.free();

    saveDatabase();

    const getStmt = db.prepare("SELECT * FROM customers WHERE id = ?");
    getStmt.bind([id]);
    getStmt.step();
    const updated = getStmt.getAsObject();
    getStmt.free();

    res.json(toCustomer(updated));
  } catch (e) {
    res.status(500).json({ message: "Error updating customer", error: String(e) });
  }
});

// DELETE /api/customers/:id  — soft delete
app.delete("/api/customers/:id", (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const existsStmt = db.prepare("SELECT id FROM customers WHERE id = ?");
    existsStmt.bind([id]);
    if (!existsStmt.step()) {
      existsStmt.free();
      return res.status(404).json({ message: `Customer ${id} not found.` });
    }
    existsStmt.free();

    const updateStmt = db.prepare("UPDATE customers SET is_active = 0, last_modified_at = ? WHERE id = ?");
    updateStmt.bind([new Date().toISOString(), id]);
    updateStmt.step();
    updateStmt.free();

    saveDatabase();

    res.sendStatus(204);
  } catch (e) {
    res.status(500).json({ message: "Error deleting customer", error: String(e) });
  }
});

// POST /api/customers/bulk-deactivate
app.post("/api/customers/bulk-deactivate", (req: Request, res: Response) => {
  try {
    const { ids } = req.body as { ids: number[] };
    if (!Array.isArray(ids) || ids.length === 0)
      return res.status(400).json({ message: "No IDs provided." });
    if (ids.length > 1000)
      return res.status(400).json({ message: "Maximum 1000 IDs per bulk operation." });

    const placeholders = ids.map(() => "?").join(",");
    const updateStmt = db.prepare(`
      UPDATE customers
      SET is_active = 0, last_modified_at = ?
      WHERE id IN (${placeholders}) AND is_active = 1
    `);
    updateStmt.bind([new Date().toISOString(), ...ids]);
    updateStmt.step();
    updateStmt.free();

    saveDatabase();

    // Count updated rows
    const countStmt = db.prepare(`SELECT changes() as count`);
    countStmt.step();
    const changes = countStmt.getAsObject().count as number;
    countStmt.free();

    res.json({ updatedCount: changes });
  } catch (e) {
    res.status(500).json({ message: "Error bulk deactivating", error: String(e) });
  }
});

// ── Global error handler ──────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "An unexpected error occurred.", detail: err.message });
});

const PORT = 3000;

console.log("Starting API server initialization...");

initDatabase().then(() => {
  console.log("Database ready, starting server...");
  app.listen(PORT, () => {
    console.log(`\n  API running → http://localhost:${PORT}`);
    console.log(`  Endpoints:`);
    console.log(`    GET    /api/customers`);
    console.log(`    GET    /api/customers/stats`);
    console.log(`    GET    /api/customers/:id`);
    console.log(`    POST   /api/customers`);
    console.log(`    PUT    /api/customers/:id`);
    console.log(`    DELETE /api/customers/:id`);
    console.log(`    POST   /api/customers/bulk-deactivate\n`);
  });
}).catch(err => {
  console.error("Failed to initialize database:");
  if (err instanceof Error) {
    console.error("  Message:", err.message);
    console.error("  Stack:", err.stack);
  } else {
    console.error("  Error:", JSON.stringify(err));
    console.error("  Type:", typeof err);
  }
  process.exit(1);
});
