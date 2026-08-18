import { Router } from "express";
import * as phieuService from "../services/phieuNhapKhoService";
import { DuplicateSoPhieuError } from "../services/phieuNhapKhoService";
import { ValidateError } from "../validators/phieuNhapKho";

export const phieuRouter = Router();

phieuRouter.get("/kho", async (_req, res) => {
  try {
    res.json(await phieuService.listKho());
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

phieuRouter.get("/vat-tu", async (_req, res) => {
  try {
    res.json(await phieuService.listVatTu());
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

phieuRouter.get("/users", async (req, res) => {
  try {
    const raw = req.query.type;
    if (raw === undefined) {
      return res.json(await phieuService.listUsers());
    }
    if (!phieuService.isUserType(raw)) {
      return res.status(400).json({ error: "type phải là thu_kho hoặc ke_toan_truong" });
    }
    res.json(await phieuService.listUsers(raw));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

phieuRouter.get("/phieu-nhap-kho", async (_req, res) => {
  try {
    res.json(await phieuService.list());
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

phieuRouter.get("/phieu-nhap-kho/:id", async (req, res) => {
  try {
    const data = await phieuService.getById(req.params.id);
    if (!data) return res.status(404).json({ error: "Không tìm thấy phiếu" });
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

phieuRouter.post("/phieu-nhap-kho", async (req, res) => {
  try {
    const data = await phieuService.create(req.body);
    res.status(201).json(data);
  } catch (e: unknown) {
    if (e instanceof ValidateError) {
      return res.status(400).json({ error: e.message, details: e.details });
    }
    if (e instanceof DuplicateSoPhieuError || (e as { code?: string }).code === "23505") {
      return res.status(409).json({ error: "Số phiếu đã tồn tại" });
    }
    console.error(e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});
