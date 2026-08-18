import { pool } from "../src/db";
import * as phieuService from "../src/services/phieuNhapKhoService";
import { DuplicateSoPhieuError } from "../src/services/phieuNhapKhoService";
import { TaoPhieuInput } from "../src/validators/phieuNhapKho";

async function resetPhieu() {
  await pool.query("TRUNCATE phieu_nhap_kho CASCADE");
}

function payload(soPhieu: string, overrides: Partial<TaoPhieuInput> = {}): TaoPhieuInput {
  return {
    so_phieu: soPhieu,
    ngay_nhap: "2026-08-17",
    don_vi: "Công ty TNHH VIMES",
    bo_phan: "Phòng kỹ thuật",
    tk_no: "152",
    tk_co: "331",
    nguoi_giao: "Nguyễn Văn A",
    kho_id: "",
    chi_tiet: [
      {
        ten_hang: "Hàng A",
        don_vi_tinh: "Cái",
        sl_chung_tu: 2,
        sl_thuc_nhap: 2,
        don_gia: 1000,
      },
      {
        ten_hang: "Hàng B",
        don_vi_tinh: "Cái",
        sl_chung_tu: 1,
        sl_thuc_nhap: 1,
        don_gia: 500,
      },
    ],
    ...overrides,
  };
}

async function khoId() {
  const kho = await phieuService.listKho();
  return kho[0].id as string;
}

afterAll(async () => {
  await resetPhieu();
});

test("tạo phiếu 2 dòng: thành tiền và tổng tiền đúng", async () => {
  await resetPhieu();
  const created = await phieuService.create(payload("PNK-TEST-0001", { kho_id: await khoId() }));

  expect(created.chi_tiet).toHaveLength(2);
  expect(created.chi_tiet[0].stt).toBe(1);
  expect(created.chi_tiet[1].stt).toBe(2);
  expect(created.chi_tiet[0].thanh_tien).toBe(2000);
  expect(created.tong_tien).toBe(2500);
  expect(created.tong_tien_bang_chu.toLowerCase()).toContain("hai nghìn");
});

test("sl_thuc_nhap = 2, don_gia = 1000 → thanh_tien = 2000", async () => {
  await resetPhieu();
  const created = await phieuService.create(
    payload("PNK-TEST-0002", {
      kho_id: await khoId(),
      chi_tiet: [
        {
          ten_hang: "Hàng A",
          don_vi_tinh: "Cái",
          sl_chung_tu: 2,
          sl_thuc_nhap: 2,
          don_gia: 1000,
        },
      ],
    })
  );
  expect(created.chi_tiet[0].thanh_tien).toBe(2000);
});

test("trùng so_phieu → lỗi", async () => {
  await resetPhieu();
  const id = await khoId();
  await phieuService.create(payload("PNK-DUP", { kho_id: id }));
  await expect(phieuService.create(payload("PNK-DUP", { kho_id: id }))).rejects.toBeInstanceOf(
    DuplicateSoPhieuError
  );
});

test("lưu phiếu khóa row vật tư và cộng tồn kho", async () => {
  await resetPhieu();
  const vatTu = (await phieuService.listVatTu()).find((v) => v.so_luong > 0);
  expect(vatTu).toBeTruthy();
  const before = vatTu!.so_luong;
  await phieuService.create(
    payload("PNK-STOCK-0001", {
      kho_id: await khoId(),
      chi_tiet: [
        {
          vat_tu_id: vatTu!.id,
          ten_hang: vatTu!.ten_hang,
          ma_so: vatTu!.ma_so,
          don_vi_tinh: vatTu!.don_vi_tinh,
          sl_chung_tu: 2,
          sl_thuc_nhap: 2,
          don_gia: vatTu!.don_gia,
        },
      ],
    })
  );
  const after = (await phieuService.listVatTu()).find((v) => v.id === vatTu!.id);
  expect(after!.so_luong).toBe(before + 2);
});
