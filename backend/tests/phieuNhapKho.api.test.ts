import request from "supertest";
import { app } from "../src/app";
import { pool } from "../src/db";

beforeAll(async () => {
  await pool.query("TRUNCATE phieu_nhap_kho CASCADE");
});

afterAll(async () => {
  await pool.query("TRUNCATE phieu_nhap_kho CASCADE");
});

test("GET /api/users theo type", async () => {
  const thuKho = await request(app).get("/api/users").query({ type: "thu_kho" });
  expect(thuKho.status).toBe(200);
  expect(thuKho.body.length).toBeGreaterThan(0);
  expect(thuKho.body.every((u: { type: string }) => u.type === "thu_kho")).toBe(true);

  const ktt = await request(app).get("/api/users").query({ type: "ke_toan_truong" });
  expect(ktt.status).toBe(200);
  expect(ktt.body.length).toBeGreaterThan(0);
  expect(ktt.body.every((u: { type: string }) => u.type === "ke_toan_truong")).toBe(true);
});

test("POST 201", async () => {
  const kho = await request(app).get("/api/kho");
  const vatTu = await request(app).get("/api/vat-tu");
  expect(kho.status).toBe(200);
  expect(kho.body.length).toBeGreaterThan(0);

  const item = vatTu.body[0];
  const res = await request(app)
    .post("/api/phieu-nhap-kho")
    .send({
      so_phieu: "PNK-API-0001",
      ngay_nhap: "2026-08-17",
      don_vi: "Công ty TNHH VIMES",
      bo_phan: "Phòng kỹ thuật",
      tk_no: "152",
      tk_co: "331",
      nguoi_giao: "Nguyễn Văn A",
      loai_chung_tu: "Hóa đơn GTGT",
      so_chung_tu: "HD-001",
      ngay_chung_tu: "2026-08-16",
      don_vi_chung_tu: "Công ty ABC",
      kho_id: kho.body[0].id,
      dia_diem: kho.body[0].dia_diem,
      so_chung_tu_goc: 1,
      nguoi_lap: "Trần Thị B",
      thu_kho: "Lê Văn C",
      ke_toan_truong: "Phạm D",
      chi_tiet: [
        {
          vat_tu_id: item.id,
          ten_hang: item.ten_hang,
          ma_so: item.ma_so,
          don_vi_tinh: item.don_vi_tinh,
          sl_chung_tu: 10,
          sl_thuc_nhap: 10,
          don_gia: item.don_gia,
        },
      ],
    });

  expect(res.status).toBe(201);
  expect(res.body.so_phieu).toBe("PNK-API-0001");
  expect(res.body.tong_tien).toBeGreaterThan(0);
});

test("POST 400 khi thiếu chi tiết", async () => {
  const res = await request(app).post("/api/phieu-nhap-kho").send({
    so_phieu: "X",
    chi_tiet: [],
  });
  expect(res.status).toBe(400);
});

test("POST 409 khi trùng số phiếu", async () => {
  const kho = await request(app).get("/api/kho");
  const body = {
    so_phieu: "PNK-API-DUP",
    ngay_nhap: "2026-08-17",
    don_vi: "Công ty TNHH VIMES",
    nguoi_giao: "Nguyễn Văn A",
    kho_id: kho.body[0].id,
    chi_tiet: [
      {
        ten_hang: "Hàng",
        don_vi_tinh: "Cái",
        sl_chung_tu: 1,
        sl_thuc_nhap: 1,
        don_gia: 100,
      },
    ],
  };
  const first = await request(app).post("/api/phieu-nhap-kho").send(body);
  expect(first.status).toBe(201);
  const second = await request(app).post("/api/phieu-nhap-kho").send(body);
  expect(second.status).toBe(409);
});
