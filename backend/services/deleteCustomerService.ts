import { Database as SqlJsDatabase } from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export class DeleteCustomerService {
  private db: SqlJsDatabase;

  constructor(db: SqlJsDatabase) {
    this.db = db;
  }

  private saveDatabase() {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(path.join(__dirname, "..", "customers.db"), buffer);
  }

  execute(id: number): { error?: string } {
    const existsStmt = this.db.prepare("SELECT id FROM customers WHERE id = ?");
    existsStmt.bind([id]);
    if (!existsStmt.step()) {
      existsStmt.free();
      return { error: `Customer ${id} not found.` };
    }
    existsStmt.free();

    const updateStmt = this.db.prepare(
      "UPDATE customers SET is_active = 0, last_modified_at = ? WHERE id = ?"
    );
    updateStmt.bind([new Date().toISOString(), id]);
    updateStmt.step();
    updateStmt.free();

    this.saveDatabase();

    return {};
  }
}
