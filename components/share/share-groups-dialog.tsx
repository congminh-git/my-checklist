"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Folder, Loader2, RotateCw, Share2, X } from "lucide-react";

type ShareGroup = { id: string; name: string; taskCount: number };

/** Popup that asks which groups to expose before creating the public link. */
export function ShareGroupsDialog({ groups }: { groups: ShareGroup[] }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => setOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  async function openDialog() {
    setOpen(true);
    setUrl(null);
    setError(null);
    if (loaded) return;
    try {
      const response = await fetch("/api/share");
      const data = await response.json();
      if (response.ok) {
        setSelected(Array.isArray(data.groupIds) ? data.groupIds : []);
        setUrl(typeof data.url === "string" ? data.url : null);
        setLoaded(true);
      }
    } catch {
      // Keep the dialog usable; the user can still pick groups and submit.
    }
  }

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function submit() {
    if (selected.length === 0) {
      setError("Chọn ít nhất một nhóm công việc.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupIds: selected }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(data.error ?? "Không thể tạo liên kết.");
      }
      setUrl(data.url);
      await navigator.clipboard.writeText(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo liên kết.");
    } finally {
      setBusy(false);
    }
  }

  async function rotate() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotate: true }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(data.error ?? "Không thể đổi liên kết.");
      }
      setUrl(data.url);
      await navigator.clipboard.writeText(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đổi liên kết.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void openDialog()}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
      >
        <Share2 className="size-4" aria-hidden />
        Chia sẻ bảng công việc
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Chọn nhóm công việc để chia sẻ"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-indigo-100 bg-white p-0 shadow-xl backdrop:bg-indigo-950/40 open:flex open:max-h-[85dvh] open:flex-col"
      >
        {open ? (
          <>
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-indigo-100 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-indigo-950">
                  Chọn nhóm để chia sẻ
                </h2>
                <p className="text-xs text-slate-500">
                  Chỉ những nhóm được chọn mới hiển thị trong link.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="flex size-8 items-center justify-center rounded-lg text-indigo-500 hover:bg-indigo-50"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="flex flex-col gap-1.5">
                {groups.map((group) => (
                  <li key={group.id}>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-indigo-100 px-3 py-2.5 text-sm text-indigo-900 hover:bg-indigo-50">
                      <input
                        type="checkbox"
                        checked={selected.includes(group.id)}
                        onChange={() => toggle(group.id)}
                        className="size-4 accent-indigo-600"
                      />
                      <Folder className="size-4 text-violet-600" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{group.name}</span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {group.taskCount}
                      </span>
                    </label>
                  </li>
                ))}
                <li>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-indigo-100 px-3 py-2.5 text-sm text-indigo-900 hover:bg-indigo-50">
                    <input
                      type="checkbox"
                      checked={selected.includes("NONE")}
                      onChange={() => toggle("NONE")}
                      className="size-4 accent-indigo-600"
                    />
                    <Folder className="size-4 text-slate-400" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">Chưa phân nhóm</span>
                  </label>
                </li>
              </ul>

              {url ? (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                    <Check className="size-3.5" aria-hidden /> Link chia sẻ
                  </p>
                  <p className="mt-1 break-all text-xs text-emerald-900">{url}</p>
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="mt-3 text-xs text-red-600">
                  {error}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-indigo-100 px-5 py-3">
              <button
                type="button"
                onClick={() => void submit()}
                disabled={busy}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Share2 className="size-4" aria-hidden />
                )}
                Tạo link chia sẻ
              </button>
              {url ? (
                <>
                  <button
                    type="button"
                    onClick={() => void copy()}
                    className="flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 px-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                  >
                    <Copy className="size-4" aria-hidden />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => void rotate()}
                    disabled={busy}
                    title="Link cũ sẽ không còn dùng được"
                    className="flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 px-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
                  >
                    <RotateCw className="size-4" aria-hidden />
                    Đổi link
                  </button>
                </>
              ) : null}
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
