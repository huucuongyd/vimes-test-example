import "./style.css";

type Kho = { id: string; ma_kho: string; ten_kho: string; dia_diem: string | null };
type VatTu = {
  id: string;
  ma_so: string;
  ten_hang: string;
  nhan_hieu: string | null;
  quy_cach: string | null;
  pham_chat: string | null;
  don_vi_tinh: string;
  don_gia: number;
  so_luong: number;
};
type Dong = {
  vat_tu_id: string;
  ten_hang: string;
  ma_so: string;
  don_vi_tinh: string;
  sl_chung_tu: number;
  sl_thuc_nhap: number;
  don_gia: number;
};
type PhieuList = {
  id: string;
  so_phieu: string;
  ngay_nhap: string;
  tong_tien: number;
  ten_kho: string;
};
type PhieuChiTietDong = {
  stt: number;
  vat_tu_id: string | null;
  ten_hang: string;
  ma_so: string | null;
  don_vi_tinh: string;
  sl_chung_tu: number;
  sl_thuc_nhap: number;
  don_gia: number;
  thanh_tien: number;
};
type PhieuDetail = PhieuList & {
  don_vi: string;
  bo_phan: string | null;
  tk_no: string | null;
  tk_co: string | null;
  nguoi_giao: string;
  loai_chung_tu: string | null;
  so_chung_tu: string | null;
  ngay_chung_tu: string | null;
  don_vi_chung_tu: string | null;
  ma_kho: string;
  dia_diem: string | null;
  tong_tien_bang_chu: string;
  so_chung_tu_goc: number | null;
  nguoi_lap: string | null;
  thu_kho: string | null;
  ke_toan_truong: string | null;
  chi_tiet: PhieuChiTietDong[];
};
type User = { id: string; ma_user: string; ho_ten: string; type: "thu_kho" | "ke_toan_truong" };

const ONES = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function readTriple(n: number, needLeading: boolean): string {
  const hundred = Math.floor(n / 100);
  const ten = Math.floor((n % 100) / 10);
  const unit = n % 10;
  const parts: string[] = [];
  if (hundred > 0) parts.push(ONES[hundred], "trăm");
  else if (needLeading && (ten > 0 || unit > 0)) parts.push("không trăm");
  if (ten > 1) {
    parts.push(ONES[ten], "mươi");
    if (unit === 1) parts.push("mốt");
    else if (unit === 5) parts.push("lăm");
    else if (unit > 0) parts.push(ONES[unit]);
  } else if (ten === 1) {
    parts.push("mười");
    if (unit === 5) parts.push("lăm");
    else if (unit > 0) parts.push(ONES[unit]);
  } else if (unit > 0) {
    if (hundred > 0 || needLeading) parts.push("lẻ");
    parts.push(ONES[unit]);
  }
  return parts.join(" ");
}

function numberToVietnamese(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "Không đồng";
  const groups: number[] = [];
  let remaining = n;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }
  const scales = ["", "nghìn", "triệu", "tỷ"];
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    parts.push(readTriple(groups[i], i !== groups.length - 1));
    if (scales[i]) parts.push(scales[i]);
  }
  const text = parts.join(" ").replace(/\s+/g, " ").trim();
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} đồng`;
}

function money(n: number) {
  return n.toLocaleString("vi-VN");
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function suggestSoPhieu() {
  const y = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 9000) + 1).padStart(4, "0");
  return `PNK-${y}-${seq}`;
}

function vatTuTooltip(v: VatTu) {
  const ton = Number(v.so_luong) <= 0 ? "Hết hàng" : `Tồn kho: ${v.so_luong}`;
  return [v.nhan_hieu && `Nhãn hiệu: ${v.nhan_hieu}`, v.quy_cach && `Quy cách: ${v.quy_cach}`, v.pham_chat && `Phẩm chất: ${v.pham_chat}`, ton]
    .filter(Boolean)
    .join("\n");
}

function emptyRow(): Dong {
  return {
    vat_tu_id: "",
    ten_hang: "",
    ma_so: "",
    don_vi_tinh: "",
    sl_chung_tu: 0,
    sl_thuc_nhap: 0,
    don_gia: 0,
  };
}

const state = {
  view: "form" as "form" | "detail",
  kho: [] as Kho[],
  vatTu: [] as VatTu[],
  thuKho: [] as User[],
  keToanTruong: [] as User[],
  rows: [emptyRow()] as Dong[],
  submitting: false,
  message: "",
  messageType: "" as "" | "ok" | "err",
  detail: null as PhieuDetail | null,
  selectedId: "",
};

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Lỗi ${res.status}`);
  }
  return data as T;
}

function val(id: string) {
  return (document.querySelector(id) as HTMLInputElement | HTMLSelectElement).value;
}

function setVal(id: string, value: string) {
  (document.querySelector(id) as HTMLInputElement | HTMLSelectElement).value = value;
}

function render() {
  const app = document.querySelector("#app")!;
  if (!app.innerHTML) {
    app.innerHTML = layout();
    bindStatic();
  }
  const showingDetail = state.view === "detail" && state.detail;
  (document.querySelector("#form") as HTMLElement).hidden = !!showingDetail;
  (document.querySelector("#detail") as HTMLElement).hidden = !showingDetail;
  if (showingDetail) {
    renderDetail();
  } else {
    renderRows();
    renderTong();
    const msg = document.querySelector("#msg")!;
    msg.className = `msg ${state.messageType}`;
    msg.textContent = state.message;
    const saveBtn = document.querySelector("#btn-save") as HTMLButtonElement;
    saveBtn.disabled = state.submitting;
    saveBtn.textContent = state.submitting ? "Đang lưu..." : "Lưu";
  }
  renderList();
}

function layout() {
  return `
  <div class="app">
    <form class="form" id="form">
      <h1>Nhập phiếu kho</h1>
      <fieldset>
        <legend>Thông tin phiếu</legend>
        <div class="grid">
          <label>Số phiếu *<input id="so_phieu" required /></label>
          <label>Ngày nhập *<input type="date" id="ngay_nhap" required /></label>
          <label>Đơn vị *<input id="don_vi" value="Công ty TNHH VIMES" required /></label>
          <label>Bộ phận<input id="bo_phan" value="Phòng kỹ thuật" /></label>
          <label>Người giao *<input id="nguoi_giao" required /></label>
          <label>Kho *
            <select id="kho" required></select>
          </label>
          <label class="span-2">Địa điểm<input id="dia_diem" /></label>
          <label>Tài khoản nợ<input id="tk_no" value="152" /></label>
          <label>Tài khoản có<input id="tk_co" value="331" /></label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Chứng từ</legend>
        <div class="grid">
          <label>Loại chứng từ<input id="loai_chung_tu" placeholder="Hóa đơn, biên bản..." /></label>
          <label>Số chứng từ<input id="so_chung_tu" /></label>
          <label>Ngày chứng từ<input type="date" id="ngay_chung_tu" /></label>
          <label>Đơn vị chứng từ<input id="don_vi_chung_tu" /></label>
          <label>Số chứng từ gốc kèm theo<input id="so_chung_tu_goc" type="number" min="0" value="1" /></label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Chi tiết hàng</legend>
        <table>
          <thead>
            <tr>
              <th>STT</th>
              <th>Vật tư</th>
              <th>ĐVT</th>
              <th>SL chứng từ</th>
              <th>SL thực nhập</th>
              <th>Đơn giá</th>
              <th>Thành tiền</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="rows"></tbody>
        </table>
        <div class="row-actions">
          <button type="button" id="btn-add">Thêm dòng</button>
        </div>
        <div class="total">
          <span class="bang-chu">Bằng chữ: <span id="bang_chu">Không đồng</span></span>
          <span>Tổng: <strong id="tong_tien">0</strong></span>
        </div>
      </fieldset>
      <fieldset>
        <legend>Người phụ trách</legend>
        <div class="grid">
          <label>Người lập phiếu<input id="nguoi_lap" /></label>
          <label>Thủ kho
            <select id="thu_kho">
              <option value="">-- chọn thủ kho --</option>
            </select>
          </label>
          <label>Kế toán trưởng
            <select id="ke_toan_truong">
              <option value="">-- chọn kế toán trưởng --</option>
            </select>
          </label>
        </div>
      </fieldset>
      <div class="actions">
        <button type="submit" class="primary" id="btn-save">Lưu</button>
        <div id="msg" class="msg"></div>
      </div>
    </form>
    <section class="form" id="detail" hidden>
      <div class="detail-head">
        <h1 id="detail-title">Chi tiết phiếu</h1>
        <button type="button" id="btn-back">Quay lại nhập phiếu</button>
      </div>
      <div id="detail-body"></div>
    </section>
    <aside class="side" id="side" hidden>
      <div class="card">
        <h2>Phiếu gần đây</h2>
        <ul id="list"></ul>
      </div>
    </aside>
  </div>`;
}

function bindStatic() {
  document.querySelector("#btn-add")!.addEventListener("click", () => {
    state.rows.push(emptyRow());
    render();
  });
  document.querySelector("#kho")!.addEventListener("change", () => {
    const kho = state.kho.find((k) => k.id === val("#kho"));
    setVal("#dia_diem", kho?.dia_diem || "");
  });
  document.querySelector("#form")!.addEventListener("submit", onSave);
  document.querySelector("#btn-back")!.addEventListener("click", () => {
    state.view = "form";
    state.detail = null;
    state.selectedId = "";
    render();
  });
}

function fillSelect(id: string, users: User[], placeholder: string) {
  const el = document.querySelector(id) as HTMLSelectElement;
  el.innerHTML =
    `<option value="">${placeholder}</option>` +
    users.map((u) => `<option value="${u.id}">${u.ma_user} — ${u.ho_ten}</option>`).join("");
}

function userName(users: User[], id: string) {
  return users.find((u) => u.id === id)?.ho_ten || "";
}

function vatTuOptions(selected: string) {
  const opts = state.vatTu
    .map((v) => {
      const hetHang = Number(v.so_luong) <= 0;
      const label = hetHang ? `${v.ma_so} — ${v.ten_hang} (hết hàng)` : `${v.ma_so} — ${v.ten_hang}`;
      const disabled = hetHang ? " disabled" : "";
      const sel = v.id === selected ? " selected" : "";
      return `<option value="${v.id}"${sel}${disabled}>${label}</option>`;
    })
    .join("");
  return `<option value="">-- chọn vật tư --</option>${opts}`;
}

function renderRows() {
  const tbody = document.querySelector("#rows")!;
  tbody.innerHTML = state.rows
    .map((row, i) => {
      const thanhTien = row.sl_thuc_nhap * row.don_gia;
      const warn = row.sl_thuc_nhap !== row.sl_chung_tu ? "warn" : "";
      const vt = state.vatTu.find((v) => v.id === row.vat_tu_id);
      const tip = vt ? vatTuTooltip(vt) : "";
      return `<tr class="${warn}" data-i="${i}">
        <td>${i + 1}</td>
        <td class="vat-tu"${tip ? ` data-tip="${escapeAttr(tip)}"` : ""}>
          <select data-f="vat_tu_id">${vatTuOptions(row.vat_tu_id)}</select>
        </td>
        <td><input data-f="don_vi_tinh" value="${escapeHtml(row.don_vi_tinh)}" /></td>
        <td class="num"><input data-f="sl_chung_tu" type="number" min="0" step="0.001" value="${row.sl_chung_tu}" /></td>
        <td class="num"><input data-f="sl_thuc_nhap" type="number" min="0" step="0.001" value="${row.sl_thuc_nhap}" /></td>
        <td class="num"><input data-f="don_gia" type="number" min="0" step="0.01" value="${row.don_gia}" /></td>
        <td class="ro">${money(thanhTien)}</td>
        <td><button type="button" class="danger" data-del="${i}">Xóa</button></td>
      </tr>`;
    })
    .join("");

  tbody.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("change", onRowChange);
    el.addEventListener("input", onRowChange);
  });
  tbody.querySelectorAll("[data-del]").forEach((el) => {
    el.addEventListener("click", () => {
      const i = Number((el as HTMLElement).dataset.del);
      state.rows.splice(i, 1);
      if (state.rows.length === 0) state.rows.push(emptyRow());
      render();
    });
  });
}

function onRowChange(e: Event) {
  const target = e.target as HTMLInputElement | HTMLSelectElement;
  const tr = target.closest("tr")!;
  const i = Number(tr.dataset.i);
  const field = target.dataset.f as keyof Dong;
  if (field === "vat_tu_id") {
    const vt = state.vatTu.find((v) => v.id === target.value);
    if (vt) {
      if (Number(vt.so_luong) <= 0) {
        state.rows[i].vat_tu_id = "";
        renderRows();
        renderTong();
        return;
      }
      state.rows[i] = {
        vat_tu_id: vt.id,
        ten_hang: vt.ten_hang,
        ma_so: vt.ma_so,
        don_vi_tinh: vt.don_vi_tinh,
        sl_chung_tu: state.rows[i].sl_chung_tu || 1,
        sl_thuc_nhap: state.rows[i].sl_thuc_nhap || 1,
        don_gia: Number(vt.don_gia),
      };
    } else {
      state.rows[i].vat_tu_id = "";
    }
    renderRows();
    renderTong();
    return;
  }
  if (field === "sl_chung_tu" || field === "sl_thuc_nhap" || field === "don_gia") {
    (state.rows[i][field] as number) = Number(target.value) || 0;
  } else {
    (state.rows[i][field] as string) = target.value;
  }
  const row = state.rows[i];
  tr.classList.toggle("warn", row.sl_thuc_nhap !== row.sl_chung_tu);
  const thanhTienCell = tr.querySelector("td.ro");
  if (thanhTienCell) thanhTienCell.textContent = money(row.sl_thuc_nhap * row.don_gia);
  renderTong();
}

function renderTong() {
  const tong = state.rows.reduce((s, r) => s + r.sl_thuc_nhap * r.don_gia, 0);
  document.querySelector("#tong_tien")!.textContent = money(tong);
  document.querySelector("#bang_chu")!.textContent = numberToVietnamese(tong);
}

function dash(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function field(label: string, value: string, span = false) {
  return `<div${span ? ' class="span-2"' : ""}><span class="lbl">${label}</span><div class="readonly">${escapeHtml(value)}</div></div>`;
}

function renderDetail() {
  const p = state.detail!;
  const title = document.querySelector("#detail-title")!;
  const body = document.querySelector("#detail-body")!;
  title.textContent = `Phiếu ${p.so_phieu}`;
  const kho = p.ma_kho ? `${p.ma_kho} — ${p.ten_kho}` : p.ten_kho;
  const rows = p.chi_tiet
    .map((row) => {
      const vt = row.vat_tu_id ? state.vatTu.find((v) => v.id === row.vat_tu_id) : undefined;
      const tip = vt ? vatTuTooltip(vt) : "";
      const ten = row.ma_so ? `${row.ma_so} — ${row.ten_hang}` : row.ten_hang;
      return `<tr>
        <td>${row.stt}</td>
        <td class="vat-tu"${tip ? ` data-tip="${escapeAttr(tip)}"` : ""}>${escapeHtml(ten)}</td>
        <td>${escapeHtml(row.don_vi_tinh)}</td>
        <td class="ro">${money(row.sl_chung_tu)}</td>
        <td class="ro">${money(row.sl_thuc_nhap)}</td>
        <td class="ro">${money(row.don_gia)}</td>
        <td class="ro">${money(row.thanh_tien)}</td>
      </tr>`;
    })
    .join("");
  body.innerHTML = `
    <fieldset>
      <legend>Thông tin phiếu</legend>
      <div class="grid">
        ${field("Số phiếu", p.so_phieu)}
        ${field("Ngày nhập", p.ngay_nhap)}
        ${field("Đơn vị", p.don_vi)}
        ${field("Bộ phận", dash(p.bo_phan))}
        ${field("Người giao", p.nguoi_giao)}
        ${field("Kho", kho)}
        ${field("Địa điểm", dash(p.dia_diem), true)}
        ${field("Tài khoản nợ", dash(p.tk_no))}
        ${field("Tài khoản có", dash(p.tk_co))}
      </div>
    </fieldset>
    <fieldset>
      <legend>Chứng từ</legend>
      <div class="grid">
        ${field("Loại chứng từ", dash(p.loai_chung_tu))}
        ${field("Số chứng từ", dash(p.so_chung_tu))}
        ${field("Ngày chứng từ", dash(p.ngay_chung_tu))}
        ${field("Đơn vị chứng từ", dash(p.don_vi_chung_tu))}
        ${field("Số chứng từ gốc kèm theo", dash(p.so_chung_tu_goc))}
      </div>
    </fieldset>
    <fieldset>
      <legend>Chi tiết hàng</legend>
      <table>
        <thead>
          <tr>
            <th>STT</th>
            <th>Vật tư</th>
            <th>ĐVT</th>
            <th>SL chứng từ</th>
            <th>SL thực nhập</th>
            <th>Đơn giá</th>
            <th>Thành tiền</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="total">
        <span class="bang-chu">Bằng chữ: ${escapeHtml(p.tong_tien_bang_chu)}</span>
        <span>Tổng: <strong>${money(p.tong_tien)}</strong></span>
      </div>
    </fieldset>
    <fieldset>
      <legend>Người phụ trách</legend>
      <div class="grid">
        ${field("Người lập phiếu", dash(p.nguoi_lap))}
        ${field("Thủ kho", dash(p.thu_kho))}
        ${field("Kế toán trưởng", dash(p.ke_toan_truong))}
      </div>
    </fieldset>
  `;
}

let cachedList: PhieuList[] = [];

function renderList() {
  const side = document.querySelector("#side") as HTMLElement | null;
  const ul = document.querySelector("#list");
  if (!side || !ul) return;
  if (cachedList.length === 0) {
    side.hidden = true;
    ul.innerHTML = "";
    return;
  }
  side.hidden = false;
  ul.innerHTML = cachedList
    .map(
      (p) =>
        `<li data-id="${p.id}" class="${p.id === state.selectedId ? "active" : ""}"><strong>${p.so_phieu}</strong><br/>${p.ten_kho} — ${money(p.tong_tien)} đ</li>`
    )
    .join("");
  ul.querySelectorAll("li[data-id]").forEach((li) => {
    li.addEventListener("click", async () => {
      const id = (li as HTMLElement).dataset.id!;
      try {
        state.detail = await api<PhieuDetail>(`/api/phieu-nhap-kho/${id}`);
        state.view = "detail";
        state.selectedId = id;
      } catch (err) {
        state.view = "form";
        state.message = err instanceof Error ? err.message : "Không tải được phiếu";
        state.messageType = "err";
      }
      render();
    });
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function escapeAttr(s: string) {
  return escapeHtml(s).replace(/\n/g, "&#10;");
}

async function onSave(e: Event) {
  e.preventDefault();
  const chiTiet = state.rows.filter((r) => r.ten_hang.trim());
  state.submitting = true;
  state.message = "";
  render();
  try {
    const created = await api<PhieuList & { tong_tien_bang_chu: string }>("/api/phieu-nhap-kho", {
      method: "POST",
      body: JSON.stringify({
        so_phieu: val("#so_phieu"),
        ngay_nhap: val("#ngay_nhap"),
        don_vi: val("#don_vi"),
        bo_phan: val("#bo_phan"),
        tk_no: val("#tk_no"),
        tk_co: val("#tk_co"),
        nguoi_giao: val("#nguoi_giao"),
        loai_chung_tu: val("#loai_chung_tu"),
        so_chung_tu: val("#so_chung_tu"),
        ngay_chung_tu: val("#ngay_chung_tu") || undefined,
        don_vi_chung_tu: val("#don_vi_chung_tu"),
        kho_id: val("#kho"),
        dia_diem: val("#dia_diem"),
        so_chung_tu_goc: Number(val("#so_chung_tu_goc") || 0),
        nguoi_lap: val("#nguoi_lap"),
        thu_kho: userName(state.thuKho, val("#thu_kho")) || undefined,
        ke_toan_truong: userName(state.keToanTruong, val("#ke_toan_truong")) || undefined,
        chi_tiet: chiTiet.map((r) => ({
          vat_tu_id: r.vat_tu_id || undefined,
          ten_hang: r.ten_hang,
          ma_so: r.ma_so,
          don_vi_tinh: r.don_vi_tinh,
          sl_chung_tu: r.sl_chung_tu,
          sl_thuc_nhap: r.sl_thuc_nhap,
          don_gia: r.don_gia,
        })),
      }),
    });
    state.message = `Đã lưu ${created.so_phieu}. ${created.tong_tien_bang_chu}`;
    state.messageType = "ok";
    state.rows = [emptyRow()];
    setVal("#so_phieu", suggestSoPhieu());
    setVal("#nguoi_giao", "");
    await loadList();
    state.vatTu = await api<VatTu[]>("/api/vat-tu");
  } catch (err) {
    state.message = err instanceof Error ? err.message : "Lỗi không xác định";
    state.messageType = "err";
  } finally {
    state.submitting = false;
    render();
  }
}

async function init() {
  render();
  setVal("#ngay_nhap", today());
  setVal("#so_phieu", suggestSoPhieu());
  state.kho = await api<Kho[]>("/api/kho");
  state.vatTu = await api<VatTu[]>("/api/vat-tu");
  state.thuKho = await api<User[]>("/api/users?type=thu_kho");
  state.keToanTruong = await api<User[]>("/api/users?type=ke_toan_truong");
  const khoSelect = document.querySelector("#kho") as HTMLSelectElement;
  khoSelect.innerHTML = state.kho
    .map((k) => `<option value="${k.id}">${k.ma_kho} — ${k.ten_kho}</option>`)
    .join("");
  if (state.kho[0]) setVal("#dia_diem", state.kho[0].dia_diem || "");
  fillSelect("#thu_kho", state.thuKho, "-- chọn thủ kho --");
  fillSelect("#ke_toan_truong", state.keToanTruong, "-- chọn kế toán trưởng --");
  await loadList();
  render();
}

async function loadList() {
  cachedList = await api<PhieuList[]>("/api/phieu-nhap-kho");
}

init().catch((err) => {
  state.message = `Không kết nối được API. Chạy backend: cd backend && npm run dev. ${err.message}`;
  state.messageType = "err";
  render();
});
