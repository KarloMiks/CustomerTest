import { Database as SqlJsDatabase } from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export class BulkDeactivateService {
  private db: SqlJsDatabase;

  constructor(db: SqlJsDatabase) {
    this.db = db;
  }

  private saveDatabase() {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(path.join(__dirname, "..", "customers.db"), buffer);
  }

  execute(ids: number[]): { error?: string; updatedCount?: number } {
    if (!Array.isArray(ids) || ids.length === 0) {
      return { error: "No IDs provided." };
    }
    if (ids.length > 1000) {
      return { error: "Maximum 1000 IDs per bulk operation." };
    }

    const placeholders = ids.map(() => "?").join(",");
    const updateStmt = this.db.prepare(`
      UPDATE customers
      SET is_active = 0, last_modified_at = ?
      WHERE id IN (${placeholders}) AND is_active = 1
    `);
    updateStmt.bind([new Date().toISOString(), ...ids]);
    updateStmt.step();
    updateStmt.free();

    this.saveDatabase();

    const countStmt = this.db.prepare(`SELECT changes() as count`);
    countStmt.step();
    const changes = (countStmt.getAsObject().count as number) || 0;
    countStmt.free();

    return { updatedCount: changes };
  }
}
