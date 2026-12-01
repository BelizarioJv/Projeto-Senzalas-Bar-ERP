import { prisma } from "../database/prisma.js";
import { ZapiService } from "./zapi.service.js";
export class BillingService {
    zapiService;
    constructor() {
        this.zapiService = new ZapiService();
    }
    async sendDebtReminders() {
        const customersInDebt = await prisma.customer.findMany({
            where: {
                debtBalance: {
                    gt: 0,
                },
            },
        });
        const results = [];
        const currencyFormatter = new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        });
        for (const customer of customersInDebt) {
            if (!customer.phone?.trim()) {
                results.push({
                    clientId: customer.id,
                    status: "ERROR",
                    error: "Telefone não informado",
                });
                continue;
            }
            const debt = currencyFormatter.format(Number(customer.debtBalance));
            const message = `Olá, ${customer.name}! Você possui um saldo devedor de ${debt}. Quando puder, passe no bar para acertarmos. Se preferir, faça o Pix para 31991615017.`;
            try {
                await this.zapiService.sendMessage(customer.phone, message);
                results.push({ clientId: customer.id, status: "SUCCESS" });
            }
            catch (error) {
                results.push({
                    clientId: customer.id,
                    status: "ERROR",
                    error: error instanceof Error
                        ? error.message
                        : "Falha desconhecida ao enviar a mensagem",
                });
            }
        }
        return results;
    }
}
