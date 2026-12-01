import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/database/prisma.js";
import { BillingService } from "@/services/billing.service.js";

const { sendMessageMock } = vi.hoisted(() => ({
  sendMessageMock: vi.fn(),
}));

vi.mock("@/database/prisma.js", () => ({
  prisma: {
    customer: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock("@/services/zapi.service.js", () => ({
  ZapiService: class {
    sendMessage = sendMessageMock;
  },
}));

//Teste unitário do serviço de cobrança, que envia mensagens de cobrança para clientes com saldo devedor. O teste verifica se o serviço encontra clientes com dívida, envia mensagens formatadas corretamente e lida com casos de erro, como clientes sem telefone ou falhas na API de envio de mensagens.
describe("BillingService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sendMessageMock.mockResolvedValue(undefined);
  });

  it("finds customers with positive debt and sends a formatted balance", async () => {
    vi.mocked(prisma.customer.findMany).mockResolvedValue([
      {
        id: 1,
        name: "Ana",
        phone: "(31) 99161-5017",
        debtBalance: 125.5,
      },
    ] as never);

    const report = await new BillingService().sendDebtReminders();

    expect(prisma.customer.findMany).toHaveBeenCalledWith({
      where: { debtBalance: { gt: 0 } },
    });
    expect(sendMessageMock).toHaveBeenCalledWith(
      "(31) 99161-5017",
      expect.stringContaining("125,50"),
    );
    expect(report).toEqual([{ clientId: 1, status: "SUCCESS" }]);
  });

  it("reports customers without a phone and continues with the remaining debtors", async () => {
    vi.mocked(prisma.customer.findMany).mockResolvedValue([
      { id: 1, name: "Ana", phone: null, debtBalance: 20 },
      { id: 2, name: "Bia", phone: "31999999999", debtBalance: 30 },
    ] as never);

    const report = await new BillingService().sendDebtReminders();

    expect(report).toEqual([
      {
        clientId: 1,
        status: "ERROR",
        error: "Telefone não informado",
      },
      { clientId: 2, status: "SUCCESS" },
    ]);
    expect(sendMessageMock).toHaveBeenCalledTimes(1);
    expect(sendMessageMock).toHaveBeenCalledWith(
      "31999999999",
      expect.any(String),
    );
  });

  it("reports an individual Z-API failure and continues sending", async () => {
    vi.mocked(prisma.customer.findMany).mockResolvedValue([
      { id: 1, name: "Ana", phone: "31999999999", debtBalance: 20 },
      { id: 2, name: "Bia", phone: "31988888888", debtBalance: 30 },
    ] as never);
    sendMessageMock
      .mockRejectedValueOnce(new Error("Z-API indisponível"))
      .mockResolvedValueOnce(undefined);

    const report = await new BillingService().sendDebtReminders();

    expect(report).toEqual([
      {
        clientId: 1,
        status: "ERROR",
        error: "Z-API indisponível",
      },
      { clientId: 2, status: "SUCCESS" },
    ]);
    expect(sendMessageMock).toHaveBeenCalledTimes(2);
  });
});
