import { Express, Request, Response } from "express";
import { Database as SqlJsDatabase } from "sql.js";
import { GetCustomersListService } from "../services/getCustomersListService.js";

export function setupGetCustomersList(app: Express, db: SqlJsDatabase) {
  const service = new GetCustomersListService(db);

  app.get("/api/customers", (req: Request, res: Response) => {
    try {
      const result = service.execute({
        pageNumber: req.query.pageNumber ? parseInt(req.query.pageNumber as string) : 1,
        pageSize: req.query.pageSize ? parseInt(req.query.pageSize as string) : 20,
        name: req.query.name as string | undefined,
        city: req.query.city as string | undefined,
        country: req.query.country as string | undefined,
        isActive: req.query.isActive as string | undefined,
        sortBy: req.query.sortBy as string | undefined,
        sortDir: req.query.sortDir as string | undefined,
      });

      res.json(result);
    } catch (e) {
      res.status(500).json({ message: "Error fetching customers", error: String(e) });
    }
  });
}
