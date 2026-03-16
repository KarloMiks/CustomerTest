import { Database as SqlJsDatabase } from "sql.js";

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

export class GetCustomerByIdService {
  private db: SqlJsDatabase;

  constructor(db: SqlJsDatabase) {
    this.db = db;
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

  execute(id: number): Customer | null {
    const stmt = this.db.prepare("SELECT * FROM customers WHERE id = ?");
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return this.toCustomer(row);
    }
    stmt.free();
    return null;
  }
}
