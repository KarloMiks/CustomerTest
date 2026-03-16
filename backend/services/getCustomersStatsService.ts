import { Database as SqlJsDatabase } from "sql.js";

export class GetCustomersStatsService {
  private db: SqlJsDatabase;

  constructor(db: SqlJsDatabase) {
    this.db = db;
  }

  execute() {
    const totalStmt = this.db.prepare("SELECT COUNT(*) as c FROM customers");
    totalStmt.step();
    const total = (totalStmt.getAsObject().c as number) || 0;
    totalStmt.free();

    const activeStmt = this.db.prepare("SELECT COUNT(*) as c FROM customers WHERE is_active = 1");
    activeStmt.step();
    const active = (activeStmt.getAsObject().c as number) || 0;
    activeStmt.free();

    const citiesStmt = this.db.prepare(`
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

    return {
      totalCount: total,
      activeCount: active,
      inactiveCount: total - active,
      topCities,
    };
  }
}
