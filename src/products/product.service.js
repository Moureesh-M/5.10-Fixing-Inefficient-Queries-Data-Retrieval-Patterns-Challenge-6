import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 10;
const DEFAULT_SORT_BY = 'createdAt';
const DEFAULT_ORDER = 'desc';

const ALLOWED_PRODUCT_FIELDS = [
  'id',
  'name',
  'description',
  'price',
  'category',
  'stock',
  'imageUrl',
  'isActive',
  'createdAt',
  'updatedAt',
];

const ALLOWED_SORT_FIELDS = new Set(ALLOWED_PRODUCT_FIELDS);
const ALLOWED_SORT_ORDERS = new Set(['asc', 'desc']);

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function parsePositiveInteger(value, fallback, fieldName) {
  if (value === undefined) return fallback;

  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    throw createHttpError(400, `${fieldName} must be a positive integer`);
  }

  return parsedValue;
}

function parseFields(fields) {
  if (!fields) return null;

  const requestedFields = [...new Set(String(fields).split(',').map((field) => field.trim()).filter(Boolean))];

  if (requestedFields.length === 0) {
    return null;
  }

  const invalidFields = requestedFields.filter((field) => !ALLOWED_PRODUCT_FIELDS.includes(field));

  if (invalidFields.length > 0) {
    throw createHttpError(400, `Invalid field selection: ${invalidFields.join(', ')}`);
  }

  return requestedFields;
}

export async function getProducts(_query) {
  const page = parsePositiveInteger(_query?.page, 1, 'page');
  const limit = parsePositiveInteger(_query?.limit, DEFAULT_LIMIT, 'limit');

  if (limit > MAX_LIMIT) {
    throw createHttpError(400, `limit must not exceed ${MAX_LIMIT}`);
  }

  const sortBy = _query?.sortBy ? String(_query.sortBy) : DEFAULT_SORT_BY;
  const order = _query?.order ? String(_query.order).toLowerCase() : DEFAULT_ORDER;
  const requestedFields = parseFields(_query?.fields);

  if (!ALLOWED_SORT_FIELDS.has(sortBy)) {
    throw createHttpError(400, `Invalid sortBy field: ${sortBy}`);
  }

  if (!ALLOWED_SORT_ORDERS.has(order)) {
    throw createHttpError(400, `Invalid order value: ${order}`);
  }

  const skip = (page - 1) * limit;
  const [total, products] = await Promise.all([
    prisma.product.count(),
    prisma.product.findMany({
      skip,
      take: limit,
      orderBy: { [sortBy]: order },
      ...(requestedFields
        ? {
            select: requestedFields.reduce((selection, field) => {
              selection[field] = true;
              return selection;
            }, {}),
          }
        : {}),
    }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    data: products,
    meta: {
      page,
      limit,
      total,
      totalPages,
      sortBy,
      order,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function getProductById(id) {
  return prisma.product.findUnique({ where: { id } });
}