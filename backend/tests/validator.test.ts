import { validate, ValidateError, TaoPhieuInput } from "../src/validators/phieuNhapKho";

function validPayload(): TaoPhieuInput {
  return {
    so_phieu: "PNK-2026-0001",
    ngay_nhap: "2026-08-17",
    don_vi: "Công ty TNHH VIMES",
    nguoi_giao: "Nguyễn Văn A",
    kho_id: "11111111-1111-1111-1111-111111111111",
    chi_tiet: [
      {
        ten_hang: "Giấy A4",
        don_vi_tinh: "Ram",
        sl_chung_tu: 10,
        sl_thuc_nhap: 10,
        don_gia: 65000,
      },
    ],
  };
}

test("từ chối phiếu không có dòng hàng", () => {
  const input = validPayload();
  input.chi_tiet = [];
  expect(() => validate(input)).toThrow(ValidateError);
});

test("từ chối số âm", () => {
  const input = validPayload();
  input.chi_tiet[0].don_gia = -1;
  expect(() => validate(input)).toThrow(ValidateError);
});

test("từ chối thiếu số phiếu / đơn vị", () => {
  const input = validPayload();
  input.so_phieu = "  ";
  input.don_vi = "";
  expect(() => validate(input)).toThrow(/Số phiếu|Đơn vị/);
});

test("payload hợp lệ không ném lỗi", () => {
  expect(() => validate(validPayload())).not.toThrow();
});
