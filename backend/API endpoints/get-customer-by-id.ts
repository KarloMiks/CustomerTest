import { Express, Request, Response } from "express";
import { Database as SqlJsDatabase } from "sql.js";
import { GetCustomerByIdService } from "../services/getCustomerByIdService.js";

export function setupGetCustomerById(app: Express, db: SqlJsDatabase) {
  const service = new GetCustomerByIdService(db);

  app.get("/api/customers/:id", (req: Request, res: Response) => {
    try {
      const customer = service.execute(parseInt(req.params.id));
      if (customer) {
        res.json(customer);
      } else {
        res.status(404).json({ message: `Customer ${req.params.id} not found.` });
      }
    } catch (e) {
      res.status(500).json({ message: "Error fetching customer", error: String(e) });
    }
  });
}
