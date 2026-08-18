const ONES = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const SCALES = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ"];

function readTriple(n: number, needLeading: boolean): string {
  const hundred = Math.floor(n / 100);
  const ten = Math.floor((n % 100) / 10);
  const unit = n % 10;
  const parts: string[] = [];

  if (hundred > 0) {
    parts.push(ONES[hundred], "trăm");
  } else if (needLeading && (ten > 0 || unit > 0)) {
    parts.push("không trăm");
  }

  if (ten > 1) {
    parts.push(ONES[ten], "mươi");
    if (unit === 1) parts.push("mốt");
    else if (unit === 5) parts.push("lăm");
    else if (unit > 0) parts.push(ONES[unit]);
  } else if (ten === 1) {
    parts.push("mười");
    if (unit === 5) parts.push("lăm");
    else if (unit > 0) parts.push(ONES[unit]);
  } else if (unit > 0) {
    if (hundred > 0 || needLeading) parts.push("lẻ");
    parts.push(ONES[unit]);
  }

  return parts.join(" ");
}

export function numberToVietnamese(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "Không đồng";

  const groups: number[] = [];
  let remaining = n;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const isHighest = i === groups.length - 1;
    parts.push(readTriple(g, !isHighest));
    if (SCALES[i]) parts.push(SCALES[i]);
  }

  const text = parts.join(" ").replace(/\s+/g, " ").trim();
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} đồng`;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
