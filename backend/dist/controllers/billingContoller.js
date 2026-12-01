import { BillingService } from "../services/billing.service.js";
const billingService = new BillingService();
export class BillingController {
    async triggerDebtReminders(req, res) {
        try {
            const report = await billingService.sendDebtReminders();
            return res.status(200).json({
                success: true,
                message: "Notificações de cobrança processadas.",
                report,
            });
        }
        catch (error) {
            console.error("Falha ao processar notificações de cobrança.", error);
            return res.status(500).json({
                success: false,
                error: error instanceof Error
                    ? error.message
                    : "Falha desconhecida ao processar as cobranças.",
            });
        }
    }
}
