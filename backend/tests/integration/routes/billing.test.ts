import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { billingRouter } from "@/routes/billingRoutes.js";
import {
  authenticatedRequest,
  createAuthenticatedApp,
  testJwtSecret,
} from "../../helpers/authenticatedApp.js";

const { sendDebtRemindersMock } = vi.hoisted(() => ({
  sendDebtRemindersMock: vi.fn(),
}));

vi.mock("@/services/billing.service.js", () => ({
  BillingService: class {
    sendDebtReminders = sendDebtRemindersMock;
  },
}));

const app = createAuthenticatedApp("/apiBilling", billingRouter);

//Testes de rotas de cobrança, que verificam se a rota de envio de notificações de cobrança exige autenticação e retorna o relatório correto para um usuário autenticado
describe("billing routes", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = testJwtSecret;
    vi.clearAllMocks();
  });

  it("requires authentication before a manual billing run", async () => {
    const response = await request(app).post("/apiBilling/send-debt-reminders");

    expect(response.status).toBe(401);
    expect(sendDebtRemindersMock).not.toHaveBeenCalled();
  });

  it("returns the per-customer billing report to an authenticated caller", async () => {
    sendDebtRemindersMock.mockResolvedValue([
      { clientId: 7, status: "SUCCESS" },
    ]);

    const response = await authenticatedRequest(app).post(
      "/apiBilling/send-debt-reminders",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Notificações de cobrança processadas.",
      report: [{ clientId: 7, status: "SUCCESS" }],
    });
  });
});
