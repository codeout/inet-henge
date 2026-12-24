export function classify(string: string) {
  return string.replace(" ", "-").toLowerCase();
}

export function xy(value?: number | { x?: number; y?: number }) {
  return typeof value === "number" ? { x: value, y: value } : { x: value?.x, y: value?.y };
}
