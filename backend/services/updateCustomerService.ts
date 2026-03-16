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

export class UpdateCustomerService {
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

  execute(
    id: number,
    data: {
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      city: string;
      country: string;
      isActive?: boolean;
    }
  ): { error?: string; data?: Customer } {
    if (!data.firstName || data.firstName.trim().length < 2) {
      return { error: "First name must be at least 2 characters." };
    }
    if (!data.lastName || data.lastName.trim().length < 2) {
      return { error: "Last name must be at least 2 characters." };
    }
    if (!data.email || !this.validateEmail(data.email)) {
      return { error: "A valid email is required." };
    }

    const existsStmt = this.db.prepare("SELECT id FROM customers WHERE id = ?");
    existsStmt.bind([id]);
    if (!existsStmt.step()) {
      existsStmt.free();
      return { error: `Customer ${id} not found.` };
    }
    existsStmt.free();

    const conflictStmt = this.db.prepare(
      "SELECT id FROM customers WHERE lower(email) = lower(?) AND id != ?"
    );
    conflictStmt.bind([data.email.toLowerCase(), id]);
    if (conflictStmt.step()) {
      conflictStmt.free();
      return { error: `Email '${data.email}' is already in use.` };
    }
    conflictStmt.free();

    const updateStmt = this.db.prepare(`
      UPDATE customers
      SET first_name = ?, last_name = ?, email = ?, phone = ?,
          city = ?, country = ?, is_active = ?, last_modified_at = ?
      WHERE id = ?
    `);
    updateStmt.bind([
      data.firstName.trim(),
      data.lastName.trim(),
      data.email.trim().toLowerCase(),
      data.phone?.trim() ?? null,
      data.city.trim(),
      data.country.trim(),
      data.isActive ? 1 : 0,
      new Date().toISOString(),
      id,
    ]);
    updateStmt.step();
    updateStmt.free();

    this.saveDatabase();

    const getStmt = this.db.prepare("SELECT * FROM customers WHERE id = ?");
    getStmt.bind([id]);
    getStmt.step();
    const updated = getStmt.getAsObject();
    getStmt.free();

    return { data: this.toCustomer(updated) };
  }
}
