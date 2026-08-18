export type DongHangInput = {
  vat_tu_id?: string;
  ten_hang: string;
  ma_so?: string;
  don_vi_tinh: string;
  sl_chung_tu: number;
  sl_thuc_nhap: number;
  don_gia: number;
};

export type TaoPhieuInput = {
  so_phieu: string;
  ngay_nhap: string;
  don_vi: string;
  bo_phan?: string;
  tk_no?: string;
  tk_co?: string;
  nguoi_giao: string;
  loai_chung_tu?: string;
  so_chung_tu?: string;
  ngay_chung_tu?: string;
  don_vi_chung_tu?: string;
  kho_id: string;
  dia_diem?: string;
  so_chung_tu_goc?: number;
  nguoi_lap?: string;
  thu_kho?: string;
  ke_toan_truong?: string;
  chi_tiet: DongHangInput[];
};

export class ValidateError extends Error {
  constructor(public details: string[]) {
    super(details.join("; "));
    this.name = "ValidateError";
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonNegNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isValidDate(value: unknown): boolean {
  if (!isNonEmpty(value) || !DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime());
}

export function validate(input: TaoPhieuInput): void {
  const details: string[] = [];

  if (!isNonEmpty(input?.so_phieu)) details.push("Số phiếu bắt buộc");
  if (!isNonEmpty(input?.don_vi)) details.push("Đơn vị bắt buộc");
  if (!isNonEmpty(input?.nguoi_giao)) details.push("Người giao bắt buộc");
  if (!isNonEmpty(input?.kho_id)) details.push("Kho bắt buộc");
  if (!isValidDate(input?.ngay_nhap)) details.push("Ngày nhập không hợp lệ (YYYY-MM-DD)");

  if (input?.ngay_chung_tu && !isValidDate(input.ngay_chung_tu)) {
    details.push("Ngày chứng từ không hợp lệ (YYYY-MM-DD)");
  }

  if (
    input?.so_chung_tu_goc !== undefined &&
    input.so_chung_tu_goc !== null &&
    !isNonNegNumber(input.so_chung_tu_goc)
  ) {
    details.push("Số chứng từ gốc phải ≥ 0");
  }

  if (!Array.isArray(input?.chi_tiet) || input.chi_tiet.length < 1) {
    details.push("Phải có ít nhất 1 dòng hàng");
  } else {
    input.chi_tiet.forEach((row, i) => {
      const stt = i + 1;
      if (!isNonEmpty(row?.ten_hang)) details.push(`Dòng ${stt}: tên hàng bắt buộc`);
      if (!isNonEmpty(row?.don_vi_tinh)) details.push(`Dòng ${stt}: đơn vị tính bắt buộc`);
      if (!isNonNegNumber(Number(row?.sl_chung_tu))) details.push(`Dòng ${stt}: SL chứng từ không hợp lệ`);
      if (!isNonNegNumber(Number(row?.sl_thuc_nhap))) details.push(`Dòng ${stt}: SL thực nhập không hợp lệ`);
      if (!isNonNegNumber(Number(row?.don_gia))) details.push(`Dòng ${stt}: đơn giá không hợp lệ`);
    });
  }

  if (details.length) throw new ValidateError(details);
}
