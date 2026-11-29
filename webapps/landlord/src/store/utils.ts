import axios from 'axios';

export function updateItems<T extends { _id?: string }>(
  updatedItem: T,
  items: T[]
): T[] {
  if (!items?.length) {
    return [updatedItem];
  }

  const index = items.findIndex((item) => item._id === updatedItem._id);
  if (index > -1) {
    return [
      ...items.slice(0, index),
      updatedItem,
      ...items.slice(index + 1, items.length)
    ];
  }

  return [...items, updatedItem];
}

export function errorStatus(error: unknown): number {
  return axios.isAxiosError(error) ? (error.response?.status ?? 500) : 500;
}
