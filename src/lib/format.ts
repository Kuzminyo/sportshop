// Форматуємо ціну детерміновано, щоб уникнути hydration mismatch:
// Node ICU і браузерний ICU можуть розходитись як у символі валюти
// ("₴" vs "грн"), так і в розділювачі тисяч. Тому робимо все вручну.

const NBSP = " "; // non-breaking space

function groupThousands(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(Math.round(n)).toString();
  // 1234567 -> "1 234 567"
  const grouped = abs.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return sign + grouped;
}

export function formatPrice(uah: number): string {
  return `${groupThousands(uah)}${NBSP}₴`;
}
