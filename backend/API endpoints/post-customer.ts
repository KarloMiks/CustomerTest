import { Express, Request, Response } from "express";
import { Database as SqlJsDatabase } from "sql.js";
import { CreateCustomerService } from "../services/createCustomerService.js";

export function setupPostCustomer(app: Express, db: SqlJsDatabase) {
  const service = new CreateCustomerService(db);

  app.post("/api/customers", (req: Request, res: Response) => {
    try {
      const { firstName, lastName, email, phone, city, country } = req.body;

      const result = service.execute({
        firstName,
        lastName,
        email,
        phone,
        city,
        country,
      });

      if (result.error) {
        return res.status(400).json({ message: result.error });
      }

      res.status(201).json(result.data);
    } catch (e) {
      res.status(500).json({ message: "Error creating customer", error: String(e) });
    }
  });
}
