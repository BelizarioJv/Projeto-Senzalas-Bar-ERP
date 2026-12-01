import { createHmac, timingSafeEqual } from "node:crypto";

export function isValidMercadoPagoSignature(input: {
  signature: string | undefined;
  requestId: string | undefined;
  dataId: string | undefined;
  secret: string;
}): boolean {
  const { signature, requestId, dataId, secret } = input;
  if (!signature || !requestId || !dataId || !/^\d+$/.test(dataId)) {
    return false;
  }

  const parts = new Map(
    signature.split(",").map((part) => {
      const separator = part.indexOf("=");
      return separator < 0
        ? [part.trim(), ""]
        : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()];
    }),
  );
  const timestamp = parts.get("ts");
  const providedSignature = parts.get("v1");
  if (
    !timestamp ||
    !/^\d+$/.test(timestamp) ||
    !providedSignature ||
    !/^[a-f\d]{64}$/i.test(providedSignature)
  ) {
    return false;
  }

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
  const expectedSignature = createHmac("sha256", secret)
    .update(manifest)
    .digest();
  const receivedSignature = Buffer.from(providedSignature, "hex");

  return (
    expectedSignature.length === receivedSignature.length &&
    timingSafeEqual(expectedSignature, receivedSignature)
  );
}
