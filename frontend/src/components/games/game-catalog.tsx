'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  type CatalogParams,
  catalogHref,
  PAGE_SIZES,
  isPageSize,
  parseCatalogParams,
} from '@/lib/games/catalog-params';
import { useGamePage } from '@/lib/games/use-games';
import { GameCard } from './game-card';

/** El catálogo público: grilla de juegos con paginación. La página y el tamaño viven en la URL. */
export function GameCatalog() {
  const router = useRouter();
  const params = parseCatalogParams(useSearchParams());
  const { data, isPending, isError } = useGamePage(params);

  const goTo = (next: CatalogParams) => router.push(catalogHref(next));

  if (isPending) return <p className="text-muted-foreground">Cargando juegos…</p>;
  if (isError) {
    return (
      <p role="alert" className="text-destructive">
        No pudimos cargar los juegos. Probá de nuevo en un rato.
      </p>
    );
  }
  if (data.total === 0) {
    return (
      <p className="text-muted-foreground">
        Todavía no hay juegos cargados. Volvé pronto, que se viene lindo.
      </p>
    );
  }

  const lastPage = Math.max(1, Math.ceil(data.total / params.pageSize));

  return (
    <section className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>

      <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={params.page <= 1}
            onClick={() => goTo({ ...params, page: params.page - 1 })}
          >
            Anterior
          </Button>
          <span className="text-sm">
            Página {params.page} de {lastPage}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={params.page >= lastPage}
            onClick={() => goTo({ ...params, page: params.page + 1 })}
          >
            Siguiente
          </Button>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span id="page-size-label">Juegos por página</span>
          <Select
            value={String(params.pageSize)}
            onValueChange={(value) => {
              const pageSize = Number(value);
              if (isPageSize(pageSize)) goTo({ page: 1, pageSize });
            }}
          >
            <SelectTrigger aria-labelledby="page-size-label" size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </nav>
    </section>
  );
}
