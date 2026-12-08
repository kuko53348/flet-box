// src/components/flet-box/tools/createList.js
import { resolveReactive } from "../widget-factory/reactiveValue.js";

const listOf = (value) => {
  const resolved = resolveReactive(value);
  return Array.isArray(resolved) ? resolved : [];
};

const countOf = (value, fallback = 0) => {
  const resolved = Number(resolveReactive(value));
  return Number.isFinite(resolved) ? Math.max(0, Math.floor(resolved)) : fallback;
};

/**
 * Creates a list of items with generated data
 * @module tools/createList
 */

/**
 * Create a list of items from a schema
 * @param {Object} schema - Data schema { field: value or function(item, index) }
 * @param {number} count - Number of items to generate (default: 10)
 * @returns {Array} Generated list
 *
 * @example
 * // Basic usage
 * const users = createList({
 *   id: () => random.id(),
 *   name: random.fullName(),
 *   age: () => random.number(18, 65),
 *   active: random.boolean()
 * }, 100);
 *
 * @example
 * // With field dependencies
 * const users = createList({
 *   name: random.fullName(),
 *   email: (item) => random.email(item.name),
 *   age: () => random.number(18, 65)
 * }, 50);
 */
export const createList = (schemaInput, countInput = 10) => {
  const schema = resolveReactive(schemaInput) || {};
  const total = countOf(countInput, 10);
  const items = [];

  for (let i = 0; i < total; i++) {
    const item = {};

    for (const [key, value] of Object.entries(schema)) {
      if (typeof value === "function") {
        // Pass the partially built item and index to the function
        item[key] = value(item, i);
      } else {
        item[key] = value;
      }
    }

    // Auto-add id if not present in schema. Object.hasOwn, not the method a
    // schema field named `hasOwnProperty` would shadow on the item.
    if (!Object.hasOwn(item, "id") && !schema.id) {
      item.id = i;
    }

    items.push(item);
  }

  return items;
};

/**
 * Create a list from existing data with transformation
 * @param {Array} data - Source data
 * @param {Object} mapper - Mapping functions { targetField: (sourceItem, index) => value }
 * @returns {Array} Transformed list
 *
 * @example
 * const apiUsers = await fetchUsers();
 * const users = createList.fromData(apiUsers, {
 *   id: (user) => user.userId,
 *   name: (user) => `${user.firstName} ${user.lastName}`,
 *   email: (user) => user.emailAddress
 * });
 */
createList.fromData = (dataInput, mapperInput) => {
  const mapper = resolveReactive(mapperInput) || {};
  return listOf(dataInput).map((item, index) => {
    const result = {};
    for (const [key, transform] of Object.entries(mapper)) {
      result[key] =
        typeof transform === "function" ? transform(item, index) : transform;
    }
    return result;
  });
};

/**
 * Create a sequential list of numbers
 * @param {number} start - Start value (inclusive)
 * @param {number} end - End value (inclusive)
 * @param {Function} mapper - Optional mapping function (receives value, index)
 * @returns {Array} Sequential list
 *
 * @example
 * createList.range(1, 10) // [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
 * createList.range(0, 5, (i) => `Item ${i}`) // ['Item 0', 'Item 1', ...]
 */
createList.range = (startInput, endInput, mapperInput = null) => {
  const start = Number(resolveReactive(startInput));
  const end = Number(resolveReactive(endInput));
  const mapper = resolveReactive(mapperInput);
  const items = [];
  if (!Number.isFinite(start) || !Number.isFinite(end)) return items;
  for (let i = start; i <= end; i++) {
    items.push(typeof mapper === "function" ? mapper(i, i - start) : i);
  }
  return items;
};

/**
 * Create a list with repeated value
 * @param {any} value - Value to repeat
 * @param {number} count - Number of repetitions
 * @returns {Array} Repeated list
 *
 * @example
 * createList.repeat({ active: true }, 10) // 10 objects with { active: true }
 */
createList.repeat = (valueInput, countInput) => {
  const value = resolveReactive(valueInput);
  const total = countOf(countInput, 0);
  // Each slot gets its own shallow copy of an object/array value: filling one
  // reference made every row the same object, so mutating one mutated all.
  return Array.from({ length: total }, () =>
    value && typeof value === "object" ? (Array.isArray(value) ? [...value] : { ...value }) : value,
  );
};

/**
 * Paginate a list
 * @param {Array} list - Source list
 * @param {number} page - Page number (1-indexed, default: 1)
 * @param {number} pageSize - Items per page (default: 20)
 * @returns {Object} Paginated result with metadata
 *
 * @example
 * const { data, totalPages, hasNext } = createList.paginate(users, 2, 50);
 */
createList.paginate = (listInput, pageInput = 1, pageSizeInput = 20) => {
  const list = listOf(listInput);
  const page = Math.max(1, countOf(pageInput, 1) || 1);
  const pageSize = Math.max(1, countOf(pageSizeInput, 20) || 20);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return {
    data: list.slice(start, end),
    page,
    pageSize,
    total: list.length,
    totalPages: Math.ceil(list.length / pageSize),
    hasNext: end < list.length,
    hasPrev: page > 1,
    startIndex: start,
    endIndex: Math.min(end, list.length),
  };
};

/**
 * Search/filter a list
 * @param {Array} list - Source list
 * @param {string|Function} query - Search string or filter function
 * @param {string[]} fields - Fields to search (if query is string)
 * @returns {Array} Filtered list
 *
 * @example
 * createList.search(users, 'Ana', ['name', 'email'])
 * createList.search(users, (user) => user.age > 30)
 */
createList.search = (listInput, queryInput, fieldsInput = null) => {
  const list = listOf(listInput);
  const query = resolveReactive(queryInput);
  const fields = resolveReactive(fieldsInput);
  if (typeof query === "function") {
    return list.filter(query);
  }

  const searchTerm = String(query ?? "").toLowerCase();
  return list.filter((item) => {
    const searchableFields = Array.isArray(fields) ? fields : Object.keys(item ?? {});
    return searchableFields.some((field) => {
      const value = item?.[field];
      // `0` and `false` are values a reader searches for; only a missing field
      // (`null`/`undefined`) has nothing to match.
      return (
        value !== null &&
        value !== undefined &&
        String(value).toLowerCase().includes(searchTerm)
      );
    });
  });
};

/**
 * Sort a list
 * @param {Array} list - Source list
 * @param {string} field - Field to sort by
 * @param {string} order - 'asc' or 'desc' (default: 'asc')
 * @returns {Array} Sorted list
 */
createList.sort = (listInput, fieldInput, orderInput = "asc") => {
  const field = resolveReactive(fieldInput);
  const order = resolveReactive(orderInput);
  const sorted = [...listOf(listInput)];
  sorted.sort((a, b) => {
    const aVal = a?.[field];
    const bVal = b?.[field];

    if (typeof aVal === "number" && typeof bVal === "number") {
      return order === "asc" ? aVal - bVal : bVal - aVal;
    }

    const aStr = String(aVal).toLowerCase();
    const bStr = String(bVal).toLowerCase();

    if (order === "asc") {
      return aStr.localeCompare(bStr);
    } else {
      return bStr.localeCompare(aStr);
    }
  });
  return sorted;
};

/**
 * Group a list by a field
 * @param {Array} list - Source list
 * @param {string} field - Field to group by
 * @returns {Object} Grouped object
 *
 * @example
 * const byStatus = createList.groupBy(users, 'status')
 */
createList.groupBy = (listInput, fieldInput) => {
  const field = resolveReactive(fieldInput);
  // A Map until the end: field values like "constructor" or "__proto__" used
  // to collide with Object.prototype members and throw or vanish.
  const groups = new Map();
  for (const item of listOf(listInput)) {
    const key = item?.[field];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return Object.fromEntries(groups);
};

export default createList;
