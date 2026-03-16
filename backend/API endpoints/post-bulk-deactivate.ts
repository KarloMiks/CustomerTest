import { Express, Request, Response } from "express";
import { Database as SqlJsDatabase } from "sql.js";
import { BulkDeactivateService } from "../services/bulkDeactivateService.js";

export function setupBulkDeactivate(app: Express, db: SqlJsDatabase) {
  const service = new BulkDeactivateService(db);

  app.post("/api/customers/bulk-deactivate", (req: Request, res: Response) => {
    try {
      const { ids } = req.body as { ids: number[] };

      const result = service.execute(ids);

      if (result.error) {
        return res.status(400).json({ message: result.error });
      }

      res.json({ updatedCount: result.updatedCount });
    } catch (e) {
      res.status(500).json({ message: "Error bulk deactivating", error: String(e) });
    }
  });
}
