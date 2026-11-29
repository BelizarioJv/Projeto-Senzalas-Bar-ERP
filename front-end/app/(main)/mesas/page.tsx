"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Armchair, ClipboardList } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Error } from "@/components/layout/Error";
import { Loading } from "@/components/layout/Loading";
import { useComandas, useComandaActions } from "@/hooks/comandas/useComandas";
import { useTables } from "@/hooks/tables/useTables";

//Pagina de mesas, onde é possível cadastrar novas mesas, visualizar todas as mesas cadastradas e abrir comandas para iniciar o atendimento. A página exibe informações relevantes sobre cada mesa, como número, capacidade e status (disponível, em atendimento ou inativa). Além disso, é possível ativar ou desativar mesas existentes e acessar as comandas abertas para cada mesa individualmente.
export default function TablesPage() {
  const [tableNumber, setTableNumber] = useState("");
  const [capacity, setCapacity] = useState("4");
  const { tablesQuery, createTableMutation, updateTableMutation } = useTables();
  const { comandasQuery } = useComandas({ status: "ABERTA" });
  const { openComandaMutation } = useComandaActions();

  if (tablesQuery.isPending || comandasQuery.isPending) {
    return <Loading message="Carregando mesas..." />;
  }

  if (tablesQuery.error || comandasQuery.error) {
    return (
      <Error
        message={
          tablesQuery.error?.message ??
          comandasQuery.error?.message ??
          "Não foi possível carregar as mesas."
        }
      />
    );
  }

  const tables = tablesQuery.data.data;
  const openComandas = comandasQuery.data.data;
  const openByTable = new Map(
    openComandas.map((comanda) => [comanda.barTableId, comanda]),
  );
  const activeCount = tables.filter((table) => table.isActive).length;
  const occupiedCount = tables.filter((table) =>
    openByTable.has(table.id),
  ).length;

  function handleCreateTable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = Number(tableNumber);
    const tableCapacity = Number(capacity);
    if (
      !Number.isInteger(number) ||
      number < 1 ||
      !Number.isInteger(tableCapacity) ||
      tableCapacity < 1
    ) {
      return;
    }

    createTableMutation.mutate(
      { number, capacity: tableCapacity },
      { onSuccess: () => setTableNumber("") },
    );
  }

  return (
    <div className="space-y-8 bg-background p-6">
      <header className="flex flex-col items-center text-center">
        <div className="flex items-center gap-3">
          <h1 className="text-4xl font-extrabold text-accent">Mesas</h1>
          <Armchair size={40} />
        </div>
        <p className="mt-2 text-muted-foreground">
          Gerencie as mesas e abra comandas para iniciar o atendimento.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-muted-foreground">Mesas cadastradas</p>
          <p className="text-2xl font-semibold">{tables.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-muted-foreground">Mesas ativas</p>
          <p className="text-2xl font-semibold">{activeCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-muted-foreground">Em atendimento</p>
          <p className="text-2xl font-semibold">{occupiedCount}</p>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 text-xl font-semibold">Cadastrar mesa</h2>
        <form
          onSubmit={handleCreateTable}
          className="flex flex-col items-end gap-4 sm:flex-row">
          <label className="w-full space-y-1">
            <span className="text-sm font-medium">Número</span>
            <input
              required
              type="number"
              min="1"
              step="1"
              value={tableNumber}
              onChange={(event) => setTableNumber(event.target.value)}
              className="h-10 w-full rounded-sm border border-input bg-background px-3"
            />
          </label>
          <label className="w-full space-y-1">
            <span className="text-sm font-medium">Capacidade</span>
            <input
              required
              type="number"
              min="1"
              step="1"
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
              className="h-10 w-full rounded-sm border border-input bg-background px-3"
            />
          </label>
          <Button
            type="submit"
            disabled={createTableMutation.isPending}
            className="w-full sm:w-auto">
            Cadastrar mesa
          </Button>
        </form>
      </Card>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Todas as mesas</h2>
        {tables.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            Nenhuma mesa cadastrada.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tables.map((table) => {
              const openComanda = openByTable.get(table.id);
              return (
                <Card key={table.id} className="gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-semibold">
                        Mesa {table.number}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Capacidade: {table.capacity} pessoas
                      </p>
                    </div>
                    <span
                      className={`rounded-sm px-2 py-1 text-xs font-medium ${
                        openComanda
                          ? "bg-amber-500/15 text-amber-700"
                          : table.isActive
                            ? "bg-green-600/15 text-green-700"
                            : "bg-muted text-muted-foreground"
                      }`}>
                      {openComanda
                        ? "Em atendimento"
                        : table.isActive
                          ? "Disponível"
                          : "Inativa"}
                    </span>
                  </div>

                  {openComanda ? (
                    <Button asChild>
                      <Link href={`/comandas/${openComanda.id}`}>
                        <ClipboardList />
                        Abrir comanda #{openComanda.id}
                      </Link>
                    </Button>
                  ) : table.isActive ? (
                    <Button
                      disabled={openComandaMutation.isPending}
                      onClick={() =>
                        openComandaMutation.mutate({ barTableId: table.id })
                      }>
                      <ClipboardList />
                      Abrir comanda
                    </Button>
                  ) : null}

                  <Button
                    variant="outline"
                    disabled={
                      updateTableMutation.isPending || Boolean(openComanda)
                    }
                    onClick={() =>
                      updateTableMutation.mutate({
                        id: table.id,
                        input: { isActive: !table.isActive },
                      })
                    }>
                    {table.isActive ? "Desativar mesa" : "Ativar mesa"}
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
