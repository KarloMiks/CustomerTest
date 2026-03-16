import { Database as SqlJsDatabase } from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  city: string;
  country: string;
  isActive: boolean;
  createdAt: string;
  lastModifiedAt: string | null;
}

export class CreateCustomerService {
  private db: SqlJsDatabase;

  constructor(db: SqlJsDatabase) {
    this.db = db;
  }

  private saveDatabase() {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(path.join(__dirname, "..", "customers.db"), buffer);
  }

  private toCustomer(row: Record<string, unknown>): Customer {
    return {
      id: row.id as number,
      firstName: row.first_name as string,
      lastName: row.last_name as string,
      email: row.email as string,
      phone: (row.phone as string | null) ?? null,
      city: row.city as string,
      country: row.country as string,
      isActive: (row.is_active as number) === 1,
      createdAt: row.created_at as string,
      lastModifiedAt: (row.last_modified_at as string | null) ?? null,
    };
  }

  private validateEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  execute(data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    city: string;
    country: string;
  }): { error?: string; data?: Customer } {
    // Validation
    if (!data.firstName || data.firstName.trim().length < 2) {
      return { error: "First name must be at least 2 characters." };
    }
    if (!data.lastName || data.lastName.trim().length < 2) {
      return { error: "Last name must be at least 2 characters." };
    }
    if (!data.email || !this.validateEmail(data.email)) {
      return { error: "A valid email is required." };
    }
    if (!data.city || !data.country) {
      return { error: "City and country are required." };
    }

    const checkStmt = this.db.prepare("SELECT id FROM customers WHERE lower(email) = lower(?)");
    checkStmt.bind([data.email.toLowerCase()]);
    if (checkStmt.step()) {
      checkStmt.free();
      return { error: `Email '${data.email}' is already in use.` };
    }
    checkStmt.free();

    const insertStmt = this.db.prepare(`
      INSERT INTO customers (first_name, last_name, email, phone, city, country, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertStmt.bind([
      data.firstName.trim(),
      data.lastName.trim(),
      data.email.trim().toLowerCase(),
      data.phone?.trim() ?? null,
      data.city.trim(),
      data.country.trim(),
      new Date().toISOString(),
    ]);
    insertStmt.step();
    insertStmt.free();

    this.saveDatabase();

    const getStmt = this.db.prepare("SELECT * FROM customers ORDER BY id DESC LIMIT 1");
    getStmt.step();
    const created = getStmt.getAsObject();
    getStmt.free();

    return { data: this.toCustomer(created) };
  }
}
