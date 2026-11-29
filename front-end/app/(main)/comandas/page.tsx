"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Error } from "@/components/layout/Error";
import { Loading } from "@/components/layout/Loading";
import { useComandas, useComandaActions } from "@/hooks/comandas/useComandas";
import { useTables } from "@/hooks/tables/useTables";
import { ComandaStatus } from "@/types/comanda";
import { formatReportCurrency } from "@/utils/reportFormat";

type StatusFilter = ComandaStatus | "TODAS";

const statusLabels: Record<ComandaStatus, string> = {
  ABERTA: "Aberta",
  FECHADA: "Fechada",
  CANCELADA: "Cancelada",
};

//Pagina de comandas, onde é possível abrir uma nova comanda e consultar o histórico de comandas existentes. A página permite filtrar as comandas por status (abertas, fechadas, canceladas ou todas) e exibe informações relevantes sobre cada comanda, como número da mesa, data de abertura, quantidade de itens e total da comanda. Além disso, é possível acessar os detalhes de cada comanda individualmente.
export default function ComandasPage() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("TODAS");
  const [selectedTableId, setSelectedTableId] = useState("");
  const { tablesQuery } = useTables();
  const { comandasQuery } = useComandas(
    statusFilter === "TODAS" ? {} : { status: statusFilter },
  );
  const { comandasQuery: openComandasQuery } = useComandas({
    status: "ABERTA",
  });
  const { openComandaMutation } = useComandaActions();

  const occupiedTableIds = useMemo(
    () =>
      new Set(
        openComandasQuery.data?.data.map((comanda) => comanda.barTableId) ?? [],
      ),
    [openComandasQuery.data],
  );

  if (
    tablesQuery.isPending ||
    comandasQuery.isPending ||
    openComandasQuery.isPending
  ) {
    return <Loading message="Carregando comandas..." />;
  }

  if (tablesQuery.error || comandasQuery.error || openComandasQuery.error) {
    return (
      <Error
        message={
          tablesQuery.error?.message ??
          comandasQuery.error?.message ??
          openComandasQuery.error?.message ??
          "Não foi possível carregar as comandas."
        }
      />
    );
  }

  const availableTables = tablesQuery.data.data.filter(
    (table) => table.isActive && !occupiedTableIds.has(table.id),
  );

  function handleOpenComanda() {
    const barTableId = Number(selectedTableId);
    if (!Number.isInteger(barTableId) || barTableId < 1) return;

    openComandaMutation.mutate(
      { barTableId },
      { onSuccess: (comanda) => router.push(`/comandas/${comanda.id}`) },
    );
  }

  return (
    <div className="space-y-8 bg-background p-6">
      <header className="flex flex-col items-center text-center">
        <div className="flex items-center gap-3">
          <h1 className="text-4xl font-extrabold text-accent">Comandas</h1>
          <ClipboardList size={40} />
        </div>
        <p className="mt-2 text-muted-foreground">
          Acompanhe comandas abertas e consulte atendimentos anteriores.
        </p>
      </header>

      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
        <label className="w-full space-y-1">
          <span className="text-sm font-medium">Mesa disponível</span>
          <select
            value={selectedTableId}
            onChange={(event) => setSelectedTableId(event.target.value)}
            className="h-10 w-full rounded-sm border border-input bg-background px-3">
            <option value="">Selecione uma mesa</option>
            {availableTables.map((table) => (
              <option key={table.id} value={table.id}>
                Mesa {table.number} · {table.capacity} lugares
              </option>
            ))}
          </select>
        </label>
        <Button
          disabled={!selectedTableId || openComandaMutation.isPending}
          onClick={handleOpenComanda}
          className="w-full sm:w-auto">
          Abrir nova comanda
        </Button>
      </Card>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-2xl font-semibold">Histórico de comandas</h2>
          <select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            className="h-10 rounded-sm border border-input bg-background px-3">
            <option value="TODAS">Todos os status</option>
            <option value="ABERTA">Abertas</option>
            <option value="FECHADA">Fechadas</option>
            <option value="CANCELADA">Canceladas</option>
          </select>
        </div>

        {comandasQuery.data.data.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            Nenhuma comanda encontrada para este filtro.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {comandasQuery.data.data.map((comanda) => (
              <Card key={comanda.id} className="gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold">
                      Comanda #{comanda.id}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Mesa {comanda.barTable.number}
                    </p>
                  </div>
                  <span className="rounded-sm bg-muted px-2 py-1 text-xs font-medium">
                    {statusLabels[comanda.status]}
                  </span>
                </div>
                <div className="space-y-1 text-sm">
                  <p>
                    Abertura:{" "}
                    {new Date(comanda.openedAt).toLocaleString("pt-BR")}
                  </p>
                  <p>
                    Itens:{" "}
                    {comanda.items.filter((item) => !item.cancelledAt).length}
                  </p>
                  <p className="font-semibold">
                    Total: {formatReportCurrency(comanda.total)}
                  </p>
                </div>
                <Button asChild variant="outline">
                  <Link href={`/comandas/${comanda.id}`}>Ver comanda</Link>
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
