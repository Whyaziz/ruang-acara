export const pageSizes = [10, 20, 30, 50, 100];
export const defaultPageSize = pageSizes[0];

export function readPagination(params) {
  const size = typeof params.pageSize === "string" ? Number(params.pageSize) : defaultPageSize;
  const pageSize = pageSizes.includes(size) ? size : defaultPageSize;
  const page = typeof params.page === "string" && /^[1-9]\d{0,14}$/.test(params.page) ? Number(params.page) : 1;
  return { page, pageSize };
}

export function visiblePageNumbers(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);

  const middleStart = Math.max(2, Math.min(current - 1, total - 3));
  const middleEnd = Math.min(middleStart + 2, total - 1);
  const middle = Array.from({ length: middleEnd - middleStart + 1 }, (_, index) => middleStart + index);
  return [
    1,
    ...(middleStart > 2 ? ["earlier"] : []),
    ...middle,
    ...(middleEnd < total - 1 ? ["later"] : []),
    total,
  ];
}
