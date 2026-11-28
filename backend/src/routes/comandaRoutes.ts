import express from "express";
import { ComandaController } from "../controllers/comandaController.js";

export const comandaRouter = express.Router();

const comandaController = new ComandaController();

//GET /comandas - Listar comandas com filtros opcionais (mesa e status)
comandaRouter.get("/", comandaController.index);
//POST /comandas - Abrir uma nova comanda em uma mesa específica
comandaRouter.post("/", comandaController.open);
//GET /comandas/:id - Mostrar detalhes de uma comanda específica, incluindo itens e informações da mesa
comandaRouter.get("/:id", comandaController.show);
//POST /comandas/:id/items - Adicionar um item a uma comanda existente
comandaRouter.post("/:id/items", comandaController.addItem);
//DELETE /comandas/:id/items/:itemId - Remover um item de uma comanda existente
comandaRouter.delete("/:id/items/:itemId", comandaController.removeItem);
//POST /comandas/:id/close - Fechar uma comanda existente
comandaRouter.post("/:id/close", comandaController.close);
//POST /comandas/:id/cancel - Cancelar uma comanda existente
comandaRouter.post("/:id/cancel", comandaController.cancel);
