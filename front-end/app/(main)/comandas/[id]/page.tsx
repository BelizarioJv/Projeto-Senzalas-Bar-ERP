"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ClipboardList, Trash2 } from "lucide-react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Error } from "@/components/layout/Error";
import { Loading } from "@/components/layout/Loading";
import { useComanda, useComandaActions } from "@/hooks/comandas/useComandas";
import { useProducts } from "@/hooks/products/useProducts";
import { ComandaStatus } from "@/types/comanda";
import { formatReportCurrency } from "@/utils/reportFormat";

const statusLabels: Record<ComandaStatus, string> = {
  ABERTA: "Aberta",
  FECHADA: "Fechada",
  CANCELADA: "Cancelada",
};

//Pagina de detalhes de comanda, onde é possível visualizar informações detalhadas sobre uma comanda específica, incluindo os itens adicionados, quantidade, preço unitário e subtotal. A página permite adicionar novos itens à comanda, remover itens existentes e realizar ações como fechar ou cancelar a comanda. Além disso, exibe informações relevantes sobre a mesa associada à comanda, data de abertura e status atual da comanda.
export default function ComandaDetailsPage() {
  const params = useParams<{ id: string }>();
  const comandaId = Number(params.id);
  const [productSearch, setProductSearch] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const { comandaQuery } = useComanda(comandaId);
  const productsQuery = useProducts({
    page: 1,
    pageSize: 50,
    name: productSearch || undefined,
  }).productsQuery;
  const {
    addItemMutation,
    removeItemMutation,
    closeComandaMutation,
    cancelComandaMutation,
  } = useComandaActions(comandaId);

  if (!Number.isInteger(comandaId) || comandaId < 1) {
    return <Error message="Identificador de comanda inválido." />;
  }

  if (comandaQuery.isPending) {
    return <Loading message="Carregando comanda..." />;
  }

  if (comandaQuery.error) {
    return <Error message={comandaQuery.error.message} />;
  }

  const comanda = comandaQuery.data;
  const activeItems = comanda.items.filter((item) => !item.cancelledAt);
  const availableProducts =
    productsQuery.data?.data.filter(
      (product) => product.status === "ATIVO" && product.currentQuantity > 0,
    ) ?? [];

  function handleAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selectedProductId = Number(productId);
    const itemQuantity = Number(quantity);
    if (
      !Number.isInteger(selectedProductId) ||
      selectedProductId < 1 ||
      !Number.isInteger(itemQuantity) ||
      itemQuantity < 1
    ) {
      return;
    }

    addItemMutation.mutate(
      {
        comandaId,
        input: { productId: selectedProductId, quantity: itemQuantity },
      },
      { onSuccess: () => setProductId("") },
    );
  }

  return (
    <div className="space-y-6 bg-background p-6">
      <Button asChild variant="outline">
        <Link href="/comandas">
          <ArrowLeft />
          Voltar às comandas
        </Link>
      </Button>

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-3">
            <ClipboardList size={34} />
            <h1 className="text-3xl font-extrabold text-accent">
              Comanda #{comanda.id}
            </h1>
          </div>
          <p className="mt-2 text-muted-foreground">
            Mesa {comanda.barTable.number} · {statusLabels[comanda.status]} ·
            Aberta em {new Date(comanda.openedAt).toLocaleString("pt-BR")}
          </p>
        </div>
        <p className="text-2xl font-bold">
          Total: {formatReportCurrency(comanda.total)}
        </p>
      </header>

      {comanda.status === "ABERTA" && (
        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Adicionar item</h2>
          {productsQuery.error ? (
            <Error message={productsQuery.error.message} />
          ) : (
            <form
              onSubmit={handleAddItem}
              className="grid gap-4 md:grid-cols-[1fr_2fr_auto_auto] md:items-end">
              <label className="space-y-1">
                <span className="text-sm font-medium">Buscar produto</span>
                <input
                  type="search"
                  value={productSearch}
                  onChange={(event) => {
                    setProductSearch(event.target.value);
                    setProductId("");
                  }}
                  placeholder="Nome do produto"
                  className="h-10 w-full rounded-sm border border-input bg-background px-3"
                />
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium">Produto</span>
                <select
                  required
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                  disabled={productsQuery.isPending}
                  className="h-10 w-full rounded-sm border border-input bg-background px-3">
                  <option value="">
                    {productsQuery.isPending
                      ? "Carregando produtos..."
                      : "Selecione um produto"}
                  </option>
                  {availableProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · estoque {product.currentQuantity} ·{" "}
                      {formatReportCurrency(product.salePrice)}
                    </option>
                  ))}
                </select>
                {!productsQuery.isPending && availableProducts.length === 0 && (
                  <span className="text-xs text-muted-foreground">
                    Nenhum produto ativo com estoque encontrado.
                  </span>
                )}
              </label>
              <label className="space-y-1">
                <span className="text-sm font-medium">Quantidade</span>
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className="h-10 w-full rounded-sm border border-input bg-background px-3"
                />
              </label>
              <Button
                type="submit"
                disabled={
                  !productId ||
                  addItemMutation.isPending ||
                  productsQuery.isPending
                }>
                Adicionar item
              </Button>
            </form>
          )}
        </Card>
      )}

      <Card className="overflow-x-auto p-6">
        <h2 className="mb-4 text-xl font-semibold">Itens da comanda</h2>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b">
              <th className="p-2">Produto</th>
              <th className="p-2">Quantidade</th>
              <th className="p-2">Preço unitário</th>
              <th className="p-2">Subtotal</th>
              <th className="p-2">Situação</th>
              {comanda.status === "ABERTA" && <th className="p-2">Ação</th>}
            </tr>
          </thead>
          <tbody>
            {comanda.items.map((item) => (
              <tr
                key={item.id}
                className={`border-b ${
                  item.cancelledAt ? "text-muted-foreground line-through" : ""
                }`}>
                <td className="p-2">{item.productName}</td>
                <td className="p-2">{item.quantity}</td>
                <td className="p-2">{formatReportCurrency(item.unitPrice)}</td>
                <td className="p-2">{formatReportCurrency(item.subtotal)}</td>
                <td className="p-2">
                  {item.cancelledAt ? "Removido" : "Ativo"}
                </td>
                {comanda.status === "ABERTA" && (
                  <td className="p-2">
                    {!item.cancelledAt && (
                      <Button
                        variant="destructive"
                        size="sm"
                        aria-label={`Remover ${item.productName}`}
                        disabled={removeItemMutation.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Remover ${item.productName} e devolver ao estoque?`,
                            )
                          ) {
                            removeItemMutation.mutate({
                              comandaId,
                              itemId: item.id,
                            });
                          }
                        }}>
                        <Trash2 />
                        Remover
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {comanda.items.length === 0 && (
              <tr>
                <td
                  colSpan={comanda.status === "ABERTA" ? 6 : 5}
                  className="p-6 text-center text-muted-foreground">
                  Nenhum item foi adicionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {comanda.items.length > 0 && activeItems.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            Não há itens ativos nesta comanda.
          </p>
        )}
      </Card>

      {comanda.status === "ABERTA" && (
        <div className="flex flex-col justify-end gap-3 sm:flex-row">
          <Button
            variant="destructive"
            disabled={cancelComandaMutation.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "Cancelar esta comanda? Os itens ativos serão devolvidos ao estoque.",
                )
              ) {
                cancelComandaMutation.mutate(comandaId);
              }
            }}>
            Cancelar comanda
          </Button>
          <Button
            disabled={
              activeItems.length === 0 || closeComandaMutation.isPending
            }
            onClick={() => {
              if (window.confirm("Fechar esta comanda?")) {
                closeComandaMutation.mutate(comandaId);
              }
            }}>
            Fechar comanda
          </Button>
        </div>
      )}
    </div>
  );
}
