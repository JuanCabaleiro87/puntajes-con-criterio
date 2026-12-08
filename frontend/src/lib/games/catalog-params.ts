export const PAGE_SIZES = [10, 20, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 20;

export interface CatalogParams {
  page: number;
  pageSize: PageSize;
}

export const isPageSize = (value: number): value is PageSize =>
  PAGE_SIZES.some((size) => size === value);

/** Lee `pagina` y `porPagina` de la URL. Un valor inválido se reemplaza por el de por defecto. */
export function parseCatalogParams(searchParams: Pick<URLSearchParams, 'get'>): CatalogParams {
  const page = Number(searchParams.get('pagina'));
  const pageSize = Number(searchParams.get('porPagina'));
  return {
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: isPageSize(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
  };
}

/** La URL del catálogo para una página y un tamaño. */
export function catalogHref({ page, pageSize }: CatalogParams): string {
  return `/?${new URLSearchParams({ pagina: String(page), porPagina: String(pageSize) })}`;
}
