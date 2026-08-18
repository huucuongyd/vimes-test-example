# Phiếu nhập kho (VIMES)

Chức năng nhập **Phiếu nhập kho** theo mẫu 01-VT (Thông tư 200/2014/TT-BTC).

- `backend/` — Node.js, Express, TypeScript, PostgreSQL
- `frontend/` — Vite + TypeScript (vanilla)

Hai project chạy độc lập. Frontend proxy `/api` sang backend `localhost:3000`.

## Yêu cầu

- Node.js 18+
- PostgreSQL đang chạy tại `localhost:5432`
- User / password: `postgres` / `postgres`
- Database: **`vimes_kho`** (tạo sẵn trước khi `db:init`)

```sql
CREATE DATABASE vimes_kho;
```

## Chạy backend

```bash
cd backend
cp .env.example .env
npm install
npm run db:init
npm run dev
```

| Lệnh | Ý nghĩa |
| --- | --- |
| `npm run db:init` | Tạo schema + seed kho, vật tư, user |
| `npm run dev` | API dev, mặc định [http://localhost:3000](http://localhost:3000) |
| `npm test` | Jest (chạy tuần tự `--runInBand`) |
| `npm run build` / `npm start` | Build TypeScript rồi chạy production |

`backend/.env`:

```
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/vimes_kho
```

Health check: [http://localhost:3000/health](http://localhost:3000/health)

## Chạy frontend

Backend phải đang chạy. Vite proxy mọi request `/api` → `http://localhost:3000`.

```bash
cd frontend
npm install
npm run dev
```

Giao diện: [http://localhost:5173](http://localhost:5173)

`npm run build` / `npm run preview` để build và xem bản production.

## Thiết kế database

Năm bảng. Quan hệ chính: **một phiếu nhập kho có nhiều dòng chi tiết**, mỗi dòng có thể gắn một vật tư để cộng tồn kho.

```mermaid
erDiagram
  kho ||--o{ phieu_nhap_kho : "kho_id"
  phieu_nhap_kho ||--|{ phieu_nhap_kho_ct : "phieu_id"
  vat_tu ||--o{ phieu_nhap_kho_ct : "vat_tu_id"

  vat_tu {
    uuid id PK
    varchar ma_so UK
    varchar ten_hang
    varchar don_vi_tinh
    numeric don_gia
    numeric so_luong
  }

  phieu_nhap_kho {
    uuid id PK
    varchar so_phieu UK
    date ngay_nhap
    uuid kho_id FK
    numeric tong_tien
  }

  phieu_nhap_kho_ct {
    uuid id PK
    uuid phieu_id FK
    int stt
    uuid vat_tu_id FK
    numeric sl_chung_tu
    numeric sl_thuc_nhap
    numeric don_gia
    numeric thanh_tien
  }
```

Schema đầy đủ: `backend/db/schema.sql`. Seed: `backend/db/seed.sql`.

### `vat_tu` — danh mục vật tư / tồn kho

Mỗi mã hàng một dòng. `so_luong` là **tồn kho hiện tại**, không phải số lượng trên phiếu.

| Cột | Vai trò |
| --- | --- |
| `id` | UUID, khóa chính |
| `ma_so` | Mã vật tư, unique |
| `ten_hang`, `nhan_hieu`, `quy_cach`, `pham_chat` | Thông tin hàng |
| `don_vi_tinh` | Đơn vị tính |
| `don_gia` | Đơn giá mặc định khi chọn hàng trên form |
| `so_luong` | Tồn kho. `NUMERIC(18,3)`, `CHECK (so_luong >= 0)` |

Đây là phiếu **nhập** kho nên khi lưu phiếu, tồn tăng: `so_luong = so_luong + sl_thuc_nhap` (không trừ). Constraint `so_luong >= 0` chặn tồn âm nếu sau này có phiếu xuất.

### `phieu_nhap_kho` — header phiếu (1 dòng / phiếu)

| Cột | Vai trò |
| --- | --- |
| `so_phieu` | Số phiếu, unique — trùng thì API trả 409 |
| `ngay_nhap`, `don_vi`, `bo_phan`, `nguoi_giao` | Thông tin chung mẫu 01-VT |
| `tk_no`, `tk_co` | Tài khoản hạch toán |
| `loai_chung_tu`, `so_chung_tu`, `ngay_chung_tu`, `don_vi_chung_tu` | Chứng từ gốc |
| `kho_id` | FK → `kho` |
| `tong_tien` | Tổng thành tiền các dòng, **tính trên server** |
| `tong_tien_bang_chu` | Đọc số tiếng Việt, tính trên server |
| `thu_kho`, `ke_toan_truong`, `nguoi_lap` | Chữ ký / người phụ trách |

### `phieu_nhap_kho_ct` — chi tiết hàng (N dòng / phiếu)

| Cột | Vai trò |
| --- | --- |
| `phieu_id` | FK → `phieu_nhap_kho`, `ON DELETE CASCADE` |
| `stt` | Số thứ tự trên phiếu, unique theo `(phieu_id, stt)` |
| `vat_tu_id` | FK → `vat_tu`, **nullable**. Có id thì cộng tồn; không có thì chỉ ghi nhận dòng hàng |
| `sl_chung_tu` | Số lượng theo chứng từ |
| `sl_thuc_nhap` | Số lượng thực nhập — dùng để cộng tồn và tính tiền |
| `don_gia`, `thanh_tien` | `thanh_tien = sl_thuc_nhap * don_gia` (làm tròn 2 số thập phân trên server) |

Bảng phụ: `kho` (danh mục kho), `users` (thủ kho / kế toán trưởng, `user_type`).

## Transaction và khóa tồn kho

Lưu phiếu nằm trong **một transaction Postgres**. Header, toàn bộ dòng chi tiết, và cập nhật `vat_tu.so_luong` cùng commit hoặc cùng rollback. Lỗi một dòng thì không còn phiếu dở, không lệch tồn.

Luồng trong `backend/src/services/phieuNhapKhoService.ts` (`create`):

1. Validate input, tính `thanh_tien` / `tong_tien` trên server.
2. `BEGIN`.
3. Gom `sl_thuc_nhap` theo `vat_tu_id` (một phiếu có thể nhập cùng mã nhiều dòng).
4. **Khóa row vật tư** trước khi ghi:
   ```sql
   SELECT id FROM vat_tu
   WHERE id = ANY($1::uuid[])
   ORDER BY id
   FOR UPDATE
   ```
5. `INSERT` header `phieu_nhap_kho`.
6. `INSERT` từng dòng `phieu_nhap_kho_ct`.
7. Cộng tồn:
   ```sql
   UPDATE vat_tu SET so_luong = so_luong + $2 WHERE id = $1
   ```
8. `COMMIT`. Lỗi bất kỳ → `ROLLBACK`, connection trả về pool.

### Vì sao cần `SELECT … FOR UPDATE`

Hai request cùng lúc nhập cùng một vật tư. Nếu không khóa:

| Thời điểm | Phiếu A | Phiếu B |
| --- | --- | --- |
| Đọc tồn | 10 | 10 |
| Cộng 5 / 3 | ghi 15 | ghi 13 |
| Kết quả | Tồn = 13 hoặc 15, mất 3 hoặc 5 | |

`FOR UPDATE` lấy **row-level exclusive lock** trên các dòng `vat_tu` đã chọn. Transaction kia phải đợi lock nhả (commit/rollback) rồi mới đọc/ghi tồn. Cộng `so_luong = so_luong + qty` chạy tuần tự trên giá trị mới nhất.

Chi tiết khóa:

- Chỉ lock những vật tư có `vat_tu_id` trên phiếu. Dòng hàng tự nhập (không gắn danh mục) không đụng `vat_tu`.
- `ORDER BY id` trước `FOR UPDATE` để mọi transaction lock cùng thứ tự UUID, tránh deadlock khi hai phiếu lock A rồi B / B rồi A.
- Lock giữ đến hết transaction, không phải chỉ lúc `SELECT`. `UPDATE` sau đó không bị xen giữa.
- Đây là **pessimistic lock** (khóa trước khi sửa), không dùng optimistic (`version` / `WHERE so_luong = $old`).

Phiếu nhập **cộng** tồn. Cùng mô hình (transaction + `FOR UPDATE` + `ORDER BY id`) dùng được cho phiếu xuất: đổi thành `so_luong = so_luong - qty` và dựa vào `CHECK (so_luong >= 0)` để rollback khi không đủ hàng.

## API

Prefix `/api`.

| Method | Path | Mô tả |
| --- | --- | --- |
| `GET` | `/api/kho` | Danh mục kho |
| `GET` | `/api/vat-tu` | Danh mục vật tư (kèm tồn) |
| `GET` | `/api/users` | User; `?type=thu_kho` hoặc `?type=ke_toan_truong` |
| `POST` | `/api/phieu-nhap-kho` | Tạo phiếu (transaction + lock tồn) |
| `GET` | `/api/phieu-nhap-kho` | Danh sách phiếu gần nhất |
| `GET` | `/api/phieu-nhap-kho/:id` | Chi tiết một phiếu |

Lỗi thường gặp khi `POST`: `400` validate, `409` trùng `so_phieu`.
