import express from "express";
import {
  createPixPayment,
  receivePixWebhook,
} from "../controllers/paymentsController.js";

export const paymentRouter = express.Router();
export const paymentWebhookRouter = express.Router();

paymentRouter.post("/pix", createPixPayment);
paymentWebhookRouter.post("/", receivePixWebhook);
