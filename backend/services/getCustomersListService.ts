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

export class GetCustomersListService {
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

  execute(params: {
    pageNumber?: number;
    pageSize?: number;
    name?: string;
    city?: string;
    country?: string;
    isActive?: string;
    sortBy?: string;
    sortDir?: string;
  }) {
    const pageNumber = Math.max(1, params.pageNumber || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 20));
    const name = params.name?.trim();
    const city = params.city?.trim();
    const country = params.country?.trim();
    const isActiveQ = params.isActive;

    const validSortCols: Record<string, string> = {
      firstname: "first_name",
      lastname: "last_name",
      email: "email",
      city: "city",
      createdat: "created_at",
      id: "id",
    };
    const sortCol = validSortCols[(params.sortBy || "id").toLowerCase()] || "id";
    const sortDir = (params.sortDir || "asc").toLowerCase() === "desc" ? "DESC" : "ASC";

    const conditions: string[] = [];
    const dbParams: any[] = [];

    if (name) {
      conditions.push("(lower(first_name || ' ' || last_name) LIKE lower(?))");
      dbParams.push(`%${name}%`);
    }
    if (city) {
      conditions.push("lower(city) LIKE lower(?)");
      dbParams.push(`%${city}%`);
    }
    if (country) {
      conditions.push("lower(country) = lower(?)");
      dbParams.push(country);
    }
    if (isActiveQ === "true") {
      conditions.push("is_active = 1");
    }
    if (isActiveQ === "false") {
      conditions.push("is_active = 0");
    }

    const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
    const offset = (pageNumber - 1) * pageSize;

    const countStmt = this.db.prepare(`SELECT COUNT(*) as c FROM customers ${where}`);
    countStmt.bind(dbParams);
    countStmt.step();
    const total = (countStmt.getAsObject().c as number) || 0;
    countStmt.free();

    const rowsStmt = this.db.prepare(
      `SELECT * FROM customers ${where} ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`
    );
    rowsStmt.bind([...dbParams, pageSize, offset]);
    const rows: Record<string, unknown>[] = [];
    while (rowsStmt.step()) {
      rows.push(rowsStmt.getAsObject());
    }
    rowsStmt.free();

    return {
      items: rows.map((r) => this.toCustomer(r)),
      totalCount: total,
      pageNumber,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }
}
