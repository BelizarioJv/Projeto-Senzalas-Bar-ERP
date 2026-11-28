import express from "express";
import { TableController } from "../controllers/tableController.js";

export const tableRouter = express.Router();

const tableController = new TableController();

// GET /tables - Listar mesas
tableRouter.get("/", tableController.index);
// GET /tables/:id - Buscar mesa específica
tableRouter.get("/:id", tableController.show);
// DELETE /tables/:id - Remover mesa
tableRouter.delete("/:id", tableController.delete);
// POST /tables - Criar mesa
tableRouter.post("/", tableController.create);
// PUT /tables/:id - Atualizar dados da mesa
tableRouter.patch("/:id", tableController.update);
