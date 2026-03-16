import express, { Request, Response, NextFunction } from "express";
import initSqlJs, { Database as SqlJsDatabase } from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { setupGetCustomersList } from "./API endpoints/get-customers-list.js";
import { setupGetCustomersStats } from "./API endpoints/get-customers-stats.js";
import { setupGetCustomerById } from "./API endpoints/get-customer-by-id.js";
import { setupPostCustomer } from "./API endpoints/post-customer.js";
import { setupPutCustomer } from "./API endpoints/put-customer.js";
import { setupDeleteCustomer } from "./API endpoints/delete-customer.js";
import { setupBulkDeactivate } from "./API endpoints/post-bulk-deactivate.js";

console.log("API starting...");

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db: SqlJsDatabase;

async function initDatabase() {
  console.log("Initializing database...");
  try {
    const SQL = await initSqlJs();
    console.log("sql.js initialized");
    const dbPath = path.join(__dirname, "customers.db");
    
    if (fs.existsSync(dbPath)) {
      const fileBuffer = fs.readFileSync(dbPath);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }

    const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    const statements = schema.split(";").filter(s => s.trim().length > 0);
    for (const stmt of statements) {
      try {
        db.run(stmt);
      } catch (e) {
      }
    }

    saveDatabase();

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

const app = express();
app.use(express.json());

app.use((_req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (_req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - start}ms)`
    );
  });
  next();
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "An unexpected error occurred.", detail: err.message });
});

const PORT = 3000;

console.log("Starting API server initialization...");

initDatabase().then(() => {
  console.log("Database ready, starting server...");
  
  setupGetCustomersList(app, db);
  setupGetCustomersStats(app, db);
  setupGetCustomerById(app, db);
  setupPostCustomer(app, db);
  setupPutCustomer(app, db);
  setupDeleteCustomer(app, db);
  setupBulkDeactivate(app, db);
  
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
