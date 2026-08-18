import express from "express";
import cors from "cors";
import { phieuRouter } from "./routes/phieuNhapKho";

export const app = express();

app.use(cors());
app.use(express.json());
app.use("/api", phieuRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));
