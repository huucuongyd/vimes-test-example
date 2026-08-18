INSERT INTO kho (ma_kho, ten_kho, dia_diem) VALUES
  ('KHO-01', 'Kho vật tư chính', 'Tầng 1 - Nhà A'),
  ('KHO-02', 'Kho thành phẩm', 'Nhà kho B')
ON CONFLICT (ma_kho) DO NOTHING;

INSERT INTO vat_tu (ma_so, ten_hang, nhan_hieu, quy_cach, pham_chat, don_vi_tinh, don_gia, so_luong) VALUES
  ('VT-001', 'Khẩu trang y tế 4 lớp', 'Nam Anh', 'Hộp 50 cái', 'Loại 1', 'Hộp', 45000, 120),
  ('VT-002', 'Găng tay khám nitrile', 'Supermax', 'Hộp 100 cái, size M', 'Loại 1', 'Hộp', 120000, 40),
  ('VT-003', 'Bơm tiêm 5ml', 'Vinahankook', 'Hộp 100 cái', 'Vô trùng', 'Hộp', 85000, 15),
  ('VT-004', 'Gạc vô trùng 8 lớp', 'Bảo Thạch', 'Gói 10 miếng 10x10cm', 'Vô trùng', 'Gói', 18000, 8),
  ('VT-005', 'Cồn sát khuẩn 70 độ', 'Bidiphar', 'Chai 1 lít', 'Dược dụng', 'Chai', 35000, 3),
  ('VT-006', 'Nước muối NaCl 0.9%', 'Kabi', 'Chai 500ml', 'Dịch truyền', 'Chai', 12000, 0),
  ('VT-007', 'Dây truyền dịch', 'B.Braun', 'Set 20 giọt/ml', 'Vô trùng', 'Bộ', 8500, 0),
  ('VT-008', 'Kim luồn tĩnh mạch 22G', 'B.Braun', 'Hộp 50 cái', 'Vô trùng', 'Hộp', 210000, 25)
ON CONFLICT (ma_so) DO UPDATE SET
  ten_hang = EXCLUDED.ten_hang,
  nhan_hieu = EXCLUDED.nhan_hieu,
  quy_cach = EXCLUDED.quy_cach,
  pham_chat = EXCLUDED.pham_chat,
  don_vi_tinh = EXCLUDED.don_vi_tinh,
  don_gia = EXCLUDED.don_gia;

UPDATE vat_tu SET so_luong = 120 WHERE ma_so = 'VT-001' AND so_luong = 0;
UPDATE vat_tu SET so_luong = 40 WHERE ma_so = 'VT-002' AND so_luong = 0;
UPDATE vat_tu SET so_luong = 15 WHERE ma_so = 'VT-003' AND so_luong = 0;
UPDATE vat_tu SET so_luong = 8 WHERE ma_so = 'VT-004' AND so_luong = 0;
UPDATE vat_tu SET so_luong = 3 WHERE ma_so = 'VT-005' AND so_luong = 0;
UPDATE vat_tu SET so_luong = 25 WHERE ma_so = 'VT-008' AND so_luong = 0;

INSERT INTO users (ma_user, ho_ten, user_type) VALUES
  ('TK-01', 'Lê Văn Cường', 'thu_kho'),
  ('TK-02', 'Nguyễn Thị Hoa', 'thu_kho'),
  ('TK-03', 'Phan Văn Nam', 'thu_kho'),
  ('KTT-01', 'Phạm Đức Minh', 'ke_toan_truong'),
  ('KTT-02', 'Trần Thị Lan', 'ke_toan_truong')
ON CONFLICT (ma_user) DO NOTHING;
