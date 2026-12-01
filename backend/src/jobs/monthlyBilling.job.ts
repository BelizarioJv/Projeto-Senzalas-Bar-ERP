import cron from "node-cron";
import { BillingService } from "../services/billing.service.js";
import { isTodayFifthBusinessDay } from "../utils/date.js";

const billingService = new BillingService();

export function initMonthlyBillingJob() {
  cron.schedule(
    "0 9 * * *",
    async () => {
      if (isTodayFifthBusinessDay()) {
        console.log(
          "Hoje é o 5º dia útil do mês. Iniciando envios de cobrança...",
        );
        try {
          const results = await billingService.sendDebtReminders();
          const sentCount = results.filter(
            (result) => result.status === "SUCCESS",
          ).length;
          console.log(
            `Cobranças Z-API processadas: ${sentCount} enviadas, ${results.length - sentCount} com erro.`,
          );
        } catch (error) {
          console.error("Falha ao executar as cobranças mensais.", error);
        }
      }
    },
    { timezone: "America/Sao_Paulo" },
  );
}
