export function kFormat(n: number): string {
    if (n < 1000) return String(n);
    const k = n / 1000;
    return `${k.toFixed(k >= 10 ? 0 : 2)}K`;
  }
  