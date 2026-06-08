import { IPaginationOptions, IResponseMeta } from '../interfaces/response.interface';

export function buildPaginationMeta(
  total: number,
  options: IPaginationOptions,
): IResponseMeta {
  const page = options.page || 1;
  const limit = options.limit || 20;
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrevious: page > 1,
  };
}
