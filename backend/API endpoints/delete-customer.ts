import { Express, Request, Response } from "express";
import { Database as SqlJsDatabase } from "sql.js";
import { DeleteCustomerService } from "../services/deleteCustomerService.js";

export function setupDeleteCustomer(app: Express, db: SqlJsDatabase) {
  const service = new DeleteCustomerService(db);

  app.delete("/api/customers/:id", (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);

      const result = service.execute(id);

      if (result.error) {
        return res.status(404).json({ message: result.error });
      }

      res.sendStatus(204);
    } catch (e) {
      res.status(500).json({ message: "Error deleting customer", error: String(e) });
    }
  });
}
