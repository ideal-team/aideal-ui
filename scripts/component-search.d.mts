export declare function searchComponents<T extends { name: string; description: string }>(
  items: readonly T[],
  query: string,
): T[];
