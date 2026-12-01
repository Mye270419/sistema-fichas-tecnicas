export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PageMeta;
}

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

/**
 * Envuelve una colección paginada en un contrato de respuesta uniforme.
 */
export function toPaginatedResponse<TItem, TResult>(
  items: TItem[],
  page: number,
  limit: number,
  total: number,
  mapItem: (item: TItem) => TResult,
): PaginatedResponse<TResult> {
  return {
    items: items.map(mapItem),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
