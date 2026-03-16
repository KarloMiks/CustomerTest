import { Express, Request, Response } from "express";
import { Database as SqlJsDatabase } from "sql.js";
import { UpdateCustomerService } from "../services/updateCustomerService.js";

export function setupPutCustomer(app: Express, db: SqlJsDatabase) {
  const service = new UpdateCustomerService(db);

  app.put("/api/customers/:id", (req: Request, res: Response) => {
    try {
      const { firstName, lastName, email, phone, city, country, isActive } = req.body;
      const id = parseInt(req.params.id);

      const result = service.execute(id, {
        firstName,
        lastName,
        email,
        phone,
        city,
        country,
        isActive,
      });

      if (result.error) {
        if (result.error.includes("not found")) {
          return res.status(404).json({ message: result.error });
        }
        return res.status(400).json({ message: result.error });
      }

      res.json(result.data);
    } catch (e) {
      res.status(500).json({ message: "Error updating customer", error: String(e) });
    }
  });
}
