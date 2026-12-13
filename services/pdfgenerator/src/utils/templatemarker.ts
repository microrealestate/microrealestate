const MARKER_PATTERN =
  /^\{\{\s*((?:\w+|\[\w+\])(?:\.(?:\w+|\[\w+\]))*)\s*\}\}$/;

export function resolveMarker(marker: unknown, values: object): string {
  if (typeof marker !== 'string') {
    return '';
  }
  const path = MARKER_PATTERN.exec(marker)?.[1];
  if (!path) {
    return '';
  }

  let current: unknown = values;
  for (const segment of path.split('.')) {
    const key = segment.replace(/^\[|\]$/g, '');
    if (
      current === null ||
      typeof current !== 'object' ||
      !Object.hasOwn(current, key)
    ) {
      return '';
    }
    current = (current as Record<string, unknown>)[key];
  }

  if (typeof current === 'string') {
    return current;
  }
  if (typeof current === 'number' && Number.isFinite(current)) {
    return String(current);
  }
  return '';
}
