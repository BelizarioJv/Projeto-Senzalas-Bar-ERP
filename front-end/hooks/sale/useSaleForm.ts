import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { useProducts } from "@/hooks/products/useProducts";
import { useCreateSale } from "@/hooks/sale/useCreateSale";
import { createPixPayment } from "@/services/payment.service";
import { showSale } from "@/services/sale.service";
import { PixPaymentData, SaleFormData } from "@/types/sale";
import { toast } from "sonner";

export function useSaleForm() {
  const { productsQuery } = useProducts();
  const createSale = useCreateSale();
  const queryClient = useQueryClient();
  const [pixSaleId, setPixSaleId] = useState<number | null>(null);
  const [pixPayerEmail, setPixPayerEmail] = useState("");
  const [pixPayment, setPixPayment] = useState<PixPaymentData | null>(null);
  const [isPixPaymentPending, setIsPixPaymentPending] = useState(false);
  const [handledPixSaleId, setHandledPixSaleId] = useState<number | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<SaleFormData>({
    defaultValues: {
      payment: "PIX",
      products: [],
      discountPercent: 0,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "products",
  });

  const products = watch("products") ?? [];
  const paymentMethod = watch("payment");
  const pixSaleQuery = useQuery({
    queryKey: ["sale", "payment-status", pixSaleId],
    queryFn: () => showSale(String(pixSaleId)),
    enabled: pixSaleId !== null,
    refetchInterval: (query) =>
      query.state.data?.paymentStatus === "PENDENTE" ? 3000 : false,
  });

  useEffect(() => {
    const paymentStatus = pixSaleQuery.data?.paymentStatus;
    if (
      pixSaleId === null ||
      handledPixSaleId === pixSaleId ||
      (paymentStatus !== "PAGO_PIX" && paymentStatus !== "CANCELADO")
    ) {
      return;
    }

    setHandledPixSaleId(pixSaleId);
    reset();
    if (paymentStatus === "PAGO_PIX") {
      toast.success("Pagamento Pix confirmado!");
      void queryClient.invalidateQueries({ queryKey: ["sale", "dashboard"] });
    } else {
      toast.error("O pagamento Pix foi cancelado ou rejeitado.");
    }
  }, [
    handledPixSaleId,
    pixSaleId,
    pixSaleQuery.data?.paymentStatus,
    queryClient,
    reset,
  ]);

  const total =
    products.reduce((acc, item) => {
      const product = productsQuery.data?.data.find(
        (availableProduct) => availableProduct.id === item.productId,
      );
      return acc + item.quantity * Number(product?.salePrice ?? 0);
    }, 0) ?? 0;

  function handleAddProduct(selectedProductId: string, quantity: number) {
    const product = productsQuery.data?.data.find(
      (p) => p.id === Number(selectedProductId),
    );
    if (!product) return;

    const existingIndex = fields.findIndex(
      (item) => item.productId === product.id,
    );

    if (existingIndex >= 0) {
      const currentQty = watch(`products.${existingIndex}.quantity`);
      setValue(`products.${existingIndex}.quantity`, currentQty + quantity);
      return;
    }

    append({
      productId: product.id,
      quantity,
    });
  }

  async function onSubmit(data: SaleFormData) {
    try {
      const { pixPayerEmail: submittedEmail, ...saleData } = data;
      const sale = await createSale.mutateAsync(saleData);

      if (saleData.payment === "PIX") {
        const email = submittedEmail?.trim() ?? "";
        setPixSaleId(sale.id);
        setPixPayerEmail(email);
        setPixPayment(null);
        await generatePix(sale.id, email);
        return;
      }

      toast.success("Venda cadastrada com sucesso!");
      reset();
    } catch (error) {
      if (error instanceof Error) {
        console.error(error);
        toast.error(error.message);
      } else {
        toast.error("Erro inesperado");
      }
    }
  }

  async function generatePix(saleId: number, payerEmail: string) {
    setIsPixPaymentPending(true);
    try {
      const payment = await createPixPayment(saleId, payerEmail);
      setPixPayment(payment);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível gerar o Pix. Tente novamente.",
      );
    } finally {
      setIsPixPaymentPending(false);
    }
  }

  function retryPixPayment() {
    if (pixSaleId !== null) {
      void generatePix(pixSaleId, pixPayerEmail);
    }
  }

  function startNewSale() {
    setPixSaleId(null);
    setPixPayerEmail("");
    setPixPayment(null);
    setHandledPixSaleId(null);
    reset();
  }

  return {
    register,
    handleSubmit,
    fields,
    products,
    total,
    handleAddProduct,
    onSubmit,
    remove,
    errors,
    productsQuery,
    createSale,
    paymentMethod,
    pixSaleId,
    pixSaleStatus: pixSaleQuery.data?.paymentStatus,
    pixPayment,
    isPixPaymentPending,
    retryPixPayment,
    startNewSale,
  };
}
