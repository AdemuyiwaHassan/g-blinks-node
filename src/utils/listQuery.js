const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

const parsePositiveInteger = (value, name, defaultValue) => {
  if (value === undefined) {
    return { value: defaultValue };
  }

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return { error: `${name} must be a positive integer` };
  }

  const parsedValue = Number(value);
  if (!Number.isSafeInteger(parsedValue)) {
    return { error: `${name} must be a positive integer` };
  }

  return { value: parsedValue };
};

const getListQuery = (query, allowedSortFields) => {
  const pageResult = parsePositiveInteger(query.page, "page", DEFAULT_PAGE);
  if (pageResult.error) {
    return pageResult;
  }

  const limitResult = parsePositiveInteger(query.limit, "limit", DEFAULT_LIMIT);
  if (limitResult.error) {
    return limitResult;
  }
  if (limitResult.value > MAX_LIMIT) {
    return { error: `limit cannot exceed ${MAX_LIMIT}` };
  }

  const order = query.order === undefined ? "asc" : query.order;
  if (typeof order !== "string" || !["asc", "desc"].includes(order)) {
    return { error: "order must be either asc or desc" };
  }

  let sort = { createdAt: -1, _id: -1 };
  if (query.sort !== undefined) {
    if (typeof query.sort !== "string" || query.sort.length === 0) {
      return { error: "sort must contain one or more valid fields" };
    }

    sort = {};
    for (const fieldToken of query.sort.split(",")) {
      const descending = fieldToken.startsWith("-");
      const field = descending ? fieldToken.slice(1) : fieldToken;
      if (!allowedSortFields.includes(field)) {
        return {
          error: `sort field must be one of: ${allowedSortFields.join(", ")}`,
        };
      }

      sort[field] = descending ? -1 : order === "desc" ? -1 : 1;
    }
  }

  const skip = (pageResult.value - 1) * limitResult.value;
  if (!Number.isSafeInteger(skip)) {
    return { error: "page and limit produce an unsupported offset" };
  }

  return {
    value: {
      page: pageResult.value,
      limit: limitResult.value,
      skip,
      sort,
    },
  };
};

module.exports = getListQuery;
