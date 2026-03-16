import { Express, Request, Response } from "express";
import { Database as SqlJsDatabase } from "sql.js";
import { GetCustomersStatsService } from "../services/getCustomersStatsService.js";

export function setupGetCustomersStats(app: Express, db: SqlJsDatabase) {
  const service = new GetCustomersStatsService(db);

  app.get("/api/customers/stats", (_req: Request, res: Response) => {
    try {
      const result = service.execute();
      res.json(result);
    } catch (e) {
      res.status(500).json({ message: "Error fetching stats", error: String(e) });
    }
  });
}
