"use client";

import { useEffect, useState } from "react";
import {
  Edit3,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { slugify } from "@/lib/utils";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  groupName: string;
  coverImage: string | null;
  displayOrder: number;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  winnerNomineeId: string | null;
  nomineeCount: number;
  voteCount: number;
}

interface NomineeOption {
  id: string;
  name: string;
  categoryId: string;
}

export function AdminCategoriesClient() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [nominees, setNominees] = useState<NomineeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [groupName, setGroupName] = useState("Hạng mục Chính");
  const [description, setDescription] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [displayOrder, setDisplayOrder] = useState(0);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "CLOSED">(
    "PUBLISHED"
  );
  const [winnerNomineeId, setWinnerNomineeId] = useState<string>("");

  async function loadData() {
    setLoading(true);
    try {
      const [catRes, nomRes] = await Promise.all([
        fetch("/api/admin/categories"),
        fetch("/api/admin/nominees"),
      ]);
      const catJson = await catRes.json();
      const nomJson = await nomRes.json();
      setCategories(catJson.categories ?? []);
      setNominees(nomJson.nominees ?? []);
    } catch {
      setError("Không thể tải danh sách hạng mục.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openCreate() {
    setEditing(null);
    setName("");
    setSlug("");
    setSlugEdited(false);
    setGroupName("Hạng mục Chính");
    setDescription("");
    setCoverImage("");
    setDisplayOrder(categories.length + 1);
    setStatus("PUBLISHED");
    setWinnerNomineeId("");
    setError(null);
    setModalOpen(true);
  }

  function openEdit(item: CategoryItem) {
    setEditing(item);
    setName(item.name);
    setSlug(item.slug);
    setSlugEdited(true);
    setGroupName(item.groupName);
    setDescription(item.description);
    setCoverImage(item.coverImage ?? "");
    setDisplayOrder(item.displayOrder);
    setStatus(item.status);
    setWinnerNomineeId(item.winnerNomineeId ?? "");
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        groupName,
        description,
        coverImage: coverImage.trim() || null,
        displayOrder: Number(displayOrder),
        status,
        ...(editing ? { winnerNomineeId: winnerNomineeId || null } : {}),
      };

      const res = await fetch(
        editing
          ? `/api/admin/categories/${editing.id}`
          : "/api/admin/categories",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Lưu hạng mục thất bại.");
        setSaving(false);
        return;
      }

      setModalOpen(false);
      await loadData();
    } catch {
      setError("Lỗi kết nối khi lưu hạng mục.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: CategoryItem) {
    if (
      !window.confirm(
        `Xóa hạng mục "${item.name}"? Tất cả đề cử và phiếu bầu trong hạng mục này cũng sẽ bị xóa.`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/admin/categories/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadData();
    }
  }

  const editingNominees = editing
    ? nominees.filter((n) => n.categoryId === editing.id)
    : [];

  const statusLabelMap: Record<string, string> = {
    PUBLISHED: "Công khai",
    DRAFT: "Nháp",
    CLOSED: "Đã đóng",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[#38bdf8]">
            Quản lý nội dung
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
            Hạng mục giải thưởng
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="btn-primary min-h-[44px]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Tạo hạng mục mới
        </button>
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
                  <th className="px-4 py-3.5">Thứ tự</th>
                  <th className="px-4 py-3.5">Tên hạng mục</th>
                  <th className="px-4 py-3.5">Nhóm</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5">Đề cử</th>
                  <th className="px-4 py-3.5">Phiếu bầu</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {categories.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-[#a1adb8]"
                    >
                      Chưa có hạng mục nào. Hãy bấm &quot;Tạo hạng mục mới&quot;.
                    </td>
                  </tr>
                ) : (
                  categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 font-medium tabular-nums text-[#a1adb8]">
                        #{cat.displayOrder}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#f8fafc]">{cat.name}</p>
                        <p className="text-xs text-[#6e7b88]">
                          /{cat.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#a1adb8]">
                        {cat.groupName}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-[4px] border px-2 py-0.5 text-[11px] font-medium ${
                            cat.status === "PUBLISHED"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                              : cat.status === "DRAFT"
                                ? "border-white/[0.09] bg-[#182028] text-[#a1adb8]"
                                : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {statusLabelMap[cat.status] ?? cat.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-[#a1adb8]">
                        {cat.nomineeCount}
                      </td>
                      <td className="px-4 py-3.5 font-medium tabular-nums text-[#f8fafc]">
                        {cat.voteCount}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/[0.09] text-[#a1adb8] transition-colors duration-150 hover:border-white/[0.2] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] active:scale-[0.97]"
                            title="Sửa"
                            aria-label={`Chỉnh sửa hạng mục ${cat.name}`}
                          >
                            <Edit3 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/[0.09] text-[#a1adb8] transition-colors duration-150 hover:border-rose-500/40 hover:text-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 active:scale-[0.97]"
                            title="Xóa"
                            aria-label={`Xóa hạng mục ${cat.name}`}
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
          aria-labelledby="category-modal-title"
        >
          <div className="surface-panel max-h-[90vh] w-full max-w-xl overflow-y-auto border-white/[0.14] p-6">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-4">
              <h2
                id="category-modal-title"
                className="font-display text-lg font-bold text-[#f8fafc]"
              >
                {editing ? "Chỉnh sửa hạng mục" : "Tạo hạng mục mới"}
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
                  htmlFor="cat-name"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Tên hạng mục *
                </label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!slugEdited) {
                      setSlug(slugify(val));
                    }
                  }}
                  placeholder="VD: Nhân vật của Năm"
                  className="input-field mt-1.5"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cat-slug"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Đường dẫn (Slug)
                  </label>
                  <input
                    id="cat-slug"
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="nhan-vat-cua-nam"
                    className="input-field mt-1.5"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cat-group"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Nhóm hạng mục
                  </label>
                  <input
                    id="cat-group"
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Hạng mục Chính"
                    className="input-field mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cat-desc"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Mô tả tiêu chí
                </label>
                <textarea
                  id="cat-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả ý nghĩa và tiêu chí bình chọn..."
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label
                  htmlFor="cat-cover"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  URL ảnh bìa (tùy chọn)
                </label>
                <input
                  id="cat-cover"
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://..."
                  className="input-field mt-1.5"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cat-order"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Thứ tự hiển thị
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="input-field mt-1.5 tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cat-status"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Trạng thái
                  </label>
                  <select
                    id="cat-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(
                        e.target.value as "DRAFT" | "PUBLISHED" | "CLOSED"
                      )
                    }
                    className="input-field mt-1.5"
                  >
                    <option value="PUBLISHED">Công khai (PUBLISHED)</option>
                    <option value="DRAFT">Nháp (DRAFT)</option>
                    <option value="CLOSED">Đã đóng (CLOSED)</option>
                  </select>
                </div>
              </div>

              {editing && (
                <div>
                  <label
                    htmlFor="cat-winner"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Người chiến thắng (Winner)
                  </label>
                  <select
                    id="cat-winner"
                    value={winnerNomineeId}
                    onChange={(e) => setWinnerNomineeId(e.target.value)}
                    className="input-field mt-1.5"
                  >
                    <option value="">-- Chưa công bố --</option>
                    {editingNominees.map((nom) => (
                      <option key={nom.id} value={nom.id}>
                        {nom.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
                  {editing ? "Lưu thay đổi" : "Tạo hạng mục"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
