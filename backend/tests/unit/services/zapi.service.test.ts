import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ZapiService } from "@/services/zapi.service.js";

vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
  },
}));

//Testes unitários do serviço ZapiService, que envia mensagens de cobrança para clientes via API Z-API. O teste verifica se o serviço formata corretamente os números de telefone brasileiros, lida com números de telefone malformados e exige o token do cliente Z-API.
describe("ZapiService", () => {
  beforeEach(() => {
    vi.stubEnv("ZAPI_INSTANCE_ID", "instance-id");
    vi.stubEnv("ZAPI_TOKEN", "instance-token");
    vi.stubEnv("ZAPI_CLIENT_TOKEN", "client-token");
    vi.mocked(axios.post).mockResolvedValue({ data: {} } as never);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("sends a masked Brazilian phone in international digits-only format", async () => {
    await new ZapiService().sendMessage(
      "(31) 99161-5017",
      "Mensagem de cobrança",
    );

    expect(axios.post).toHaveBeenCalledWith(
      "https://api.z-api.io/instances/instance-id/token/instance-token/send-text",
      {
        phone: "5531991615017",
        message: "Mensagem de cobrança",
      },
      expect.objectContaining({
        headers: {
          "Client-Token": "client-token",
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }),
    );
  });

  it("rejects malformed phone numbers without making a request", async () => {
    await expect(
      new ZapiService().sendMessage("123", "Mensagem"),
    ).rejects.toThrow("Telefone inválido");

    expect(axios.post).not.toHaveBeenCalled();
  });

  it("requires the Z-API client token", async () => {
    vi.stubEnv("ZAPI_CLIENT_TOKEN", "");

    await expect(
      new ZapiService().sendMessage("31991615017", "Mensagem"),
    ).rejects.toThrow("Variáveis de ambiente do Z-API não configuradas");

    expect(axios.post).not.toHaveBeenCalled();
  });
});
