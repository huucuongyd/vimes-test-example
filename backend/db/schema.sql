CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Danh mục kho
CREATE TABLE IF NOT EXISTS kho (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_kho      VARCHAR(50)  NOT NULL UNIQUE,
  ten_kho     VARCHAR(255) NOT NULL,
  dia_diem    VARCHAR(255),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Danh mục vật tư / hàng hóa
CREATE TABLE IF NOT EXISTS vat_tu (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_so        VARCHAR(50)  NOT NULL UNIQUE,
  ten_hang     VARCHAR(500) NOT NULL,
  nhan_hieu    VARCHAR(255),
  quy_cach     VARCHAR(255),
  pham_chat    VARCHAR(255),
  don_vi_tinh  VARCHAR(50)  NOT NULL,
  don_gia      NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (don_gia >= 0),
  so_luong     NUMERIC(18,3) NOT NULL DEFAULT 0 CHECK (so_luong >= 0),
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Người dùng (thủ kho / kế toán trưởng)
CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ma_user     VARCHAR(50)  NOT NULL UNIQUE,
  ho_ten      VARCHAR(255) NOT NULL,
  user_type   VARCHAR(50)  NOT NULL CHECK (user_type IN ('thu_kho', 'ke_toan_truong')),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_type ON users (user_type);

-- Header phiếu nhập kho
CREATE TABLE IF NOT EXISTS phieu_nhap_kho (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  so_phieu           VARCHAR(50)  NOT NULL UNIQUE,
  ngay_nhap          DATE         NOT NULL,
  don_vi             VARCHAR(255) NOT NULL,
  bo_phan            VARCHAR(255),
  tk_no              VARCHAR(50),
  tk_co              VARCHAR(50),
  nguoi_giao         VARCHAR(255) NOT NULL,
  loai_chung_tu      VARCHAR(255),
  so_chung_tu        VARCHAR(100),
  ngay_chung_tu      DATE,
  don_vi_chung_tu    VARCHAR(255),
  kho_id             UUID         NOT NULL REFERENCES kho(id),
  dia_diem           VARCHAR(255),
  tong_tien          NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (tong_tien >= 0),
  tong_tien_bang_chu VARCHAR(500),
  so_chung_tu_goc    INTEGER      CHECK (so_chung_tu_goc IS NULL OR so_chung_tu_goc >= 0),
  nguoi_lap          VARCHAR(255),
  thu_kho            VARCHAR(255),
  ke_toan_truong     VARCHAR(255),
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Chi tiết dòng hàng
CREATE TABLE IF NOT EXISTS phieu_nhap_kho_ct (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phieu_id      UUID NOT NULL REFERENCES phieu_nhap_kho(id) ON DELETE CASCADE,
  stt           INTEGER NOT NULL CHECK (stt > 0),
  vat_tu_id     UUID REFERENCES vat_tu(id),
  ten_hang      VARCHAR(500) NOT NULL,
  ma_so         VARCHAR(50),
  don_vi_tinh   VARCHAR(50)  NOT NULL,
  sl_chung_tu   NUMERIC(18,3) NOT NULL DEFAULT 0 CHECK (sl_chung_tu >= 0),
  sl_thuc_nhap  NUMERIC(18,3) NOT NULL DEFAULT 0 CHECK (sl_thuc_nhap >= 0),
  don_gia       NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (don_gia >= 0),
  thanh_tien    NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (thanh_tien >= 0),
  UNIQUE (phieu_id, stt)
);

CREATE INDEX IF NOT EXISTS idx_phieu_ngay ON phieu_nhap_kho (ngay_nhap DESC);
CREATE INDEX IF NOT EXISTS idx_ct_phieu ON phieu_nhap_kho_ct (phieu_id);

ALTER TABLE vat_tu ADD COLUMN IF NOT EXISTS so_luong NUMERIC(18,3) NOT NULL DEFAULT 0;
