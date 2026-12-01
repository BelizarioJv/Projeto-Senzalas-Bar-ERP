import axios from "axios";
export class ZapiService {
    async sendMessage(telefone, mensagem) {
        const instanceId = process.env.ZAPI_INSTANCE_ID;
        const token = process.env.ZAPI_TOKEN;
        const clientToken = process.env.ZAPI_CLIENT_TOKEN;
        if (!instanceId || !token || !clientToken) {
            throw new Error("Variáveis de ambiente do Z-API não configuradas.");
        }
        const phone = normalizeBrazilianPhone(telefone);
        const url = `https://api.z-api.io/instances/${encodeURIComponent(instanceId)}/token/${encodeURIComponent(token)}/send-text`;
        await axios.post(url, {
            phone,
            message: mensagem,
        }, {
            headers: {
                "Client-Token": clientToken,
                "Content-Type": "application/json",
            },
            timeout: 15000,
        });
    }
}
function normalizeBrazilianPhone(phone) {
    const digits = phone.replace(/\D/g, "");
    if (/^55\d{10,11}$/.test(digits)) {
        return digits;
    }
    if (/^\d{10,11}$/.test(digits)) {
        return `55${digits}`;
    }
    throw new Error("Telefone inválido para a Z-API; informe DDD e número brasileiro.");
}
