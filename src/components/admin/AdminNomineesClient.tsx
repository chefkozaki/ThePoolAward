"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AtSign,
  Edit3,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { normalizeDiscordUsername } from "@/lib/discord";

interface CategoryOption {
  id: string;
  name: string;
}

interface NomineeItem {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  subtitle: string;
  description: string;
  imageUrl: string | null;
  discordUsername: string | null;
  externalUrl: string | null;
  displayOrder: number;
  voteCount: number;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/webp", 0.82));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

export function AdminNomineesClient() {
  const [nominees, setNominees] = useState<NomineeItem[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState("ALL");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NomineeItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [discordUsername, setDiscordUsername] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState(1);

  async function loadData() {
    setLoading(true);
    try {
      const [nomRes, catRes] = await Promise.all([
        fetch("/api/admin/nominees"),
        fetch("/api/admin/categories"),
      ]);
      const nomJson = await nomRes.json();
      const catJson = await catRes.json();
      setNominees(nomJson.nominees ?? []);
      setCategories(catJson.categories ?? []);
    } catch {
      setError("Không thể tải danh sách đề cử.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nominees.filter((n) => {
      if (filterCat !== "ALL" && n.categoryId !== filterCat) return false;
      if (!q) return true;
      return (
        n.name.toLowerCase().includes(q) ||
        n.subtitle.toLowerCase().includes(q) ||
        (n.discordUsername ?? "").toLowerCase().includes(q)
      );
    });
  }, [nominees, filterCat, search]);

  function openCreate() {
    setEditing(null);
    setCategoryId(
      filterCat !== "ALL" ? filterCat : (categories[0]?.id ?? "")
    );
    setName("");
    setSubtitle("");
    setDescription("");
    setDiscordUsername("");
    setImageUrl("");
    setExternalUrl("");
    setDisplayOrder(1);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(item: NomineeItem) {
    setEditing(item);
    setCategoryId(item.categoryId);
    setName(item.name);
    setSubtitle(item.subtitle);
    setDescription(item.description);
    setDiscordUsername(item.discordUsername ?? "");
    setImageUrl(item.imageUrl ?? "");
    setExternalUrl(item.externalUrl ?? "");
    setDisplayOrder(item.displayOrder);
    setError(null);
    setModalOpen(true);
  }

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
    } catch {
      setError("Không thể xử lý tệp ảnh đã chọn.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        categoryId,
        name,
        subtitle,
        description,
        discordUsername: discordUsername.trim() || null,
        imageUrl: imageUrl.trim() || null,
        externalUrl: externalUrl.trim() || null,
        displayOrder: Number(displayOrder),
      };

      const res = await fetch(
        editing ? `/api/admin/nominees/${editing.id}` : "/api/admin/nominees",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Lưu đề cử thất bại.");
        setSaving(false);
        return;
      }

      setModalOpen(false);
      await loadData();
    } catch {
      setError("Lỗi kết nối khi lưu đề cử.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: NomineeItem) {
    if (!window.confirm(`Xóa đề cử "${item.name}"?`)) return;
    const res = await fetch(`/api/admin/nominees/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadData();
    }
  }

  const normalizedPreview = normalizeDiscordUsername(discordUsername);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[#38bdf8]">
            Quản lý đề cử & chống tự bình chọn
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
            Danh sách đề cử
          </h1>
        </div>

        <button
          type="button"
          disabled={categories.length === 0}
          onClick={openCreate}
          className="btn-primary min-h-[44px]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Thêm đề cử mới
        </button>
      </div>

      {/* Filters */}
      <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="sm:w-72">
          <label htmlFor="nominees-filter-cat" className="sr-only">
            Lọc theo hạng mục
          </label>
          <select
            id="nominees-filter-cat"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="input-field"
          >
            <option value="ALL">Tất cả hạng mục ({nominees.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="nominees-search" className="sr-only">
            Tìm tên hoặc @discord
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e7b88]"
            strokeWidth={1.75}
          />
          <input
            id="nominees-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên hoặc @discord..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#38bdf8]" strokeWidth={1.75} />
        </div>
      ) : (
        <div className="surface-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.09] bg-[#0e1217] text-xs font-medium text-[#6e7b88]">
                  <th className="px-4 py-3.5">Đề cử</th>
                  <th className="px-4 py-3.5">Hạng mục</th>
                  <th className="px-4 py-3.5">Discord Username</th>
                  <th className="px-4 py-3.5">Số phiếu</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-[#a1adb8]"
                    >
                      Không có đề cử nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  filtered.map((nom) => (
                    <tr key={nom.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {nom.imageUrl ? (
                            <img
                              src={nom.imageUrl}
                              alt={nom.name}
                              className="h-10 w-10 rounded-[4px] object-cover ring-1 ring-white/[0.1]"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-white/[0.09] bg-[#182028] text-xs font-semibold text-[#a1adb8]">
                              {nom.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-[#f8fafc]">
                              {nom.name}
                            </p>
                            <p className="text-xs text-[#a1adb8]">
                              {nom.subtitle || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#a1adb8]">
                        {nom.categoryName}
                      </td>
                      <td className="px-4 py-3.5">
                        {nom.discordUsername ? (
                          <span className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.09] bg-[#182028] px-2.5 py-1 text-xs font-medium text-[#38bdf8]">
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                            @{nom.discordUsername}
                          </span>
                        ) : (
                          <span className="text-xs text-[#6e7b88]">
                            Không gắn Discord
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium tabular-nums text-[#f8fafc]">
                        {nom.voteCount}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(nom)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/[0.09] text-[#a1adb8] transition-colors duration-150 hover:border-white/[0.2] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] active:scale-[0.97]"
                            title="Sửa"
                            aria-label={`Chỉnh sửa đề cử ${nom.name}`}
                          >
                            <Edit3 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(nom)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/[0.09] text-[#a1adb8] transition-colors duration-150 hover:border-rose-500/40 hover:text-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 active:scale-[0.97]"
                            title="Xóa"
                            aria-label={`Xóa đề cử ${nom.name}`}
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nominee-modal-title"
        >
          <div className="surface-panel max-h-[90vh] w-full max-w-xl overflow-y-auto border-white/[0.14] p-6">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-4">
              <h2
                id="nominee-modal-title"
                className="font-display text-lg font-bold text-[#f8fafc]"
              >
                {editing ? "Chỉnh sửa đề cử" : "Thêm đề cử mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#a1adb8] hover:bg-white/[0.08] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-[4px] border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="nom-modal-cat"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Hạng mục *
                </label>
                <select
                  id="nom-modal-cat"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="input-field mt-1.5"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="nom-modal-name"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Tên đề cử *
                  </label>
                  <input
                    id="nom-modal-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Nguyễn Minh Hải"
                    className="input-field mt-1.5"
                  />
                </div>
                <div>
                  <label
                    htmlFor="nom-modal-subtitle"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Phụ đề / Vai trò
                  </label>
                  <input
                    id="nom-modal-subtitle"
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="VD: Leader Sự kiện"
                    className="input-field mt-1.5"
                  />
                </div>
              </div>

              {/* Discord Username for Self-Vote Prevention */}
              <div className="rounded-[6px] border border-white/[0.09] bg-[#0e1217] p-4">
                <label
                  htmlFor="nom-modal-discord"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#38bdf8]"
                >
                  <AtSign className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Discord Username (chống tự bình chọn cho bản thân)
                </label>
                <input
                  id="nom-modal-discord"
                  type="text"
                  value={discordUsername}
                  onChange={(e) => setDiscordUsername(e.target.value)}
                  placeholder="vd: kozaki hoặc @kozaki (để trống nếu là sự kiện/khoảnh khắc)"
                  className="input-field mt-2"
                />
                <p className="mt-2 text-[11px] leading-relaxed text-[#a1adb8]">
                  Khi thành viên có Discord username trùng khớp đăng nhập, hệ
                  thống sẽ tự động khóa nút bình chọn đề cử này.{" "}
                  {normalizedPreview && (
                    <span className="font-medium text-[#38bdf8]">
                      Giá trị chuẩn hóa: @{normalizedPreview}
                    </span>
                  )}
                </p>
              </div>

              <div>
                <label
                  htmlFor="nom-modal-desc"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Mô tả chi tiết
                </label>
                <textarea
                  id="nom-modal-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Lý do đề cử hoặc thành tích nổi bật..."
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label
                  htmlFor="nom-modal-image"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Ảnh đại diện (URL hoặc tải ảnh trực tiếp)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="nom-modal-image"
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... hoặc tải tệp ảnh"
                    className="input-field flex-1"
                  />
                  <label className="btn-secondary shrink-0 cursor-pointer text-xs">
                    <Upload className="h-4 w-4" strokeWidth={1.75} />
                    Tải ảnh
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="nom-modal-external"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Link tham khảo (tùy chọn)
                  </label>
                  <input
                    id="nom-modal-external"
                    type="text"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="input-field mt-1.5"
                  />
                </div>

                <div>
                  <label
                    htmlFor="nom-modal-order"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Thứ tự hiển thị
                  </label>
                  <input
                    id="nom-modal-order"
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="input-field mt-1.5 tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-white/[0.09] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary min-h-[40px]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary min-h-[40px]"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                  {editing ? "Lưu thay đổi" : "Thêm đề cử"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
