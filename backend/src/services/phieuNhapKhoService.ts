import { pool } from "../db";
import { numberToVietnamese, round2 } from "../utils/numberToVietnamese";
import {
  TaoPhieuInput,
  validate,
  ValidateError,
} from "../validators/phieuNhapKho";

export class DuplicateSoPhieuError extends Error {
  code = "23505";
  constructor() {
    super("Số phiếu đã tồn tại");
    this.name = "DuplicateSoPhieuError";
  }
}

function toNumber(value: unknown): number {
  return Number(value);
}

export async function listKho() {
  const { rows } = await pool.query(
    "SELECT id, ma_kho, ten_kho, dia_diem FROM kho ORDER BY ma_kho"
  );
  return rows;
}

export async function listVatTu() {
  const { rows } = await pool.query(
    `SELECT id, ma_so, ten_hang, nhan_hieu, quy_cach, pham_chat, don_vi_tinh, don_gia, so_luong
     FROM vat_tu ORDER BY ma_so`
  );
  return rows.map((r) => ({
    ...r,
    don_gia: toNumber(r.don_gia),
    so_luong: toNumber(r.so_luong),
  }));
}

const USER_TYPES = ["thu_kho", "ke_toan_truong"] as const;
export type UserType = (typeof USER_TYPES)[number];

export function isUserType(value: unknown): value is UserType {
  return typeof value === "string" && (USER_TYPES as readonly string[]).includes(value);
}

export async function listUsers(type?: UserType) {
  const sql = type
    ? `SELECT id, ma_user, ho_ten, user_type AS type FROM users WHERE user_type = $1 ORDER BY ho_ten`
    : `SELECT id, ma_user, ho_ten, user_type AS type FROM users ORDER BY user_type, ho_ten`;
  const { rows } = await pool.query(sql, type ? [type] : []);
  return rows;
}

export async function list(limit = 20) {
  const { rows } = await pool.query(
    `SELECT p.id, p.so_phieu, p.ngay_nhap, p.don_vi, p.tong_tien, p.tong_tien_bang_chu,
            k.ma_kho, k.ten_kho
     FROM phieu_nhap_kho p
     JOIN kho k ON k.id = p.kho_id
     ORDER BY p.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return rows.map((r) => ({ ...r, tong_tien: toNumber(r.tong_tien) }));
}

export async function getById(id: string) {
  const header = await pool.query(
    `SELECT p.*, k.ma_kho, k.ten_kho
     FROM phieu_nhap_kho p
     JOIN kho k ON k.id = p.kho_id
     WHERE p.id = $1`,
    [id]
  );
  if (header.rowCount === 0) return null;

  const chiTiet = await pool.query(
    `SELECT * FROM phieu_nhap_kho_ct WHERE phieu_id = $1 ORDER BY stt`,
    [id]
  );

  const p = header.rows[0];
  return {
    ...p,
    tong_tien: toNumber(p.tong_tien),
    so_chung_tu_goc: p.so_chung_tu_goc === null ? null : Number(p.so_chung_tu_goc),
    chi_tiet: chiTiet.rows.map((r) => ({
      ...r,
      sl_chung_tu: toNumber(r.sl_chung_tu),
      sl_thuc_nhap: toNumber(r.sl_thuc_nhap),
      don_gia: toNumber(r.don_gia),
      thanh_tien: toNumber(r.thanh_tien),
    })),
  };
}

export async function create(input: TaoPhieuInput) {
  validate(input);

  const chiTiet = input.chi_tiet.map((row, index) => {
    const slThucNhap = Number(row.sl_thuc_nhap);
    const donGia = Number(row.don_gia);
    const thanhTien = round2(slThucNhap * donGia);
    return {
      stt: index + 1,
      vat_tu_id: row.vat_tu_id || null,
      ten_hang: row.ten_hang.trim(),
      ma_so: row.ma_so?.trim() || null,
      don_vi_tinh: row.don_vi_tinh.trim(),
      sl_chung_tu: Number(row.sl_chung_tu),
      sl_thuc_nhap: slThucNhap,
      don_gia: donGia,
      thanh_tien: thanhTien,
    };
  });

  const tongTien = round2(chiTiet.reduce((s, r) => s + r.thanh_tien, 0));
  const tongTienBangChu = numberToVietnamese(tongTien);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const qtyByVatTu = new Map<string, number>();
    for (const row of chiTiet) {
      if (!row.vat_tu_id) continue;
      qtyByVatTu.set(row.vat_tu_id, (qtyByVatTu.get(row.vat_tu_id) || 0) + row.sl_thuc_nhap);
    }
    const vatTuIds = [...qtyByVatTu.keys()].sort();
    if (vatTuIds.length > 0) {
      await client.query(
        `SELECT id FROM vat_tu WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE`,
        [vatTuIds]
      );
    }

    const header = await client.query(
      `INSERT INTO phieu_nhap_kho (
        so_phieu, ngay_nhap, don_vi, bo_phan, tk_no, tk_co,
        nguoi_giao, loai_chung_tu, so_chung_tu, ngay_chung_tu, don_vi_chung_tu,
        kho_id, dia_diem, tong_tien, tong_tien_bang_chu, so_chung_tu_goc,
        nguoi_lap, thu_kho, ke_toan_truong
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19
      ) RETURNING *`,
      [
        input.so_phieu.trim(),
        input.ngay_nhap,
        input.don_vi.trim(),
        input.bo_phan?.trim() || null,
        input.tk_no?.trim() || null,
        input.tk_co?.trim() || null,
        input.nguoi_giao.trim(),
        input.loai_chung_tu?.trim() || null,
        input.so_chung_tu?.trim() || null,
        input.ngay_chung_tu || null,
        input.don_vi_chung_tu?.trim() || null,
        input.kho_id,
        input.dia_diem?.trim() || null,
        tongTien,
        tongTienBangChu,
        input.so_chung_tu_goc ?? null,
        input.nguoi_lap?.trim() || null,
        input.thu_kho?.trim() || null,
        input.ke_toan_truong?.trim() || null,
      ]
    );

    const phieu = header.rows[0];

    for (const row of chiTiet) {
      await client.query(
        `INSERT INTO phieu_nhap_kho_ct (
          phieu_id, stt, vat_tu_id, ten_hang, ma_so, don_vi_tinh,
          sl_chung_tu, sl_thuc_nhap, don_gia, thanh_tien
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          phieu.id,
          row.stt,
          row.vat_tu_id,
          row.ten_hang,
          row.ma_so,
          row.don_vi_tinh,
          row.sl_chung_tu,
          row.sl_thuc_nhap,
          row.don_gia,
          row.thanh_tien,
        ]
      );
    }

    for (const [vatTuId, qty] of qtyByVatTu) {
      await client.query(`UPDATE vat_tu SET so_luong = so_luong + $2 WHERE id = $1`, [
        vatTuId,
        qty,
      ]);
    }

    await client.query("COMMIT");
    const created = await getById(phieu.id);
    if (!created) throw new Error("Không đọc lại được phiếu vừa tạo");
    return created;
  } catch (e: unknown) {
    await client.query("ROLLBACK");
    const err = e as { code?: string };
    if (err.code === "23505") throw new DuplicateSoPhieuError();
    throw e;
  } finally {
    client.release();
  }
}

export { ValidateError };
