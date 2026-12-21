"use client";

import { useActionState, useState, useTransition } from "react";
import {
  ChevronDown,
  Folder,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { TaskGroupWithCount } from "@/lib/db/queries";
import {
  createGroup,
  deleteGroup,
  updateGroup,
  type GroupActionState,
} from "@/app/actions/groups";
import { Modal } from "@/components/ui/modal";

const inputClass =
  "h-10 w-full rounded-xl border border-indigo-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

function GroupForm({
  action,
  group,
  submitLabel,
  onSuccess,
}: {
  action: (
    prev: GroupActionState,
    formData: FormData,
  ) => Promise<GroupActionState>;
  group?: TaskGroupWithCount;
  submitLabel: string;
  onSuccess: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {
    error: null,
  } as GroupActionState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {group ? <input type="hidden" name="id" value={group.id} /> : null}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="group-name" className="text-sm font-medium">
          Tên nhóm <span className="text-red-500">*</span>
        </label>
        <input
          id="group-name"
          name="name"
          required
          maxLength={100}
          defaultValue={group?.name ?? ""}
          placeholder="Ví dụ: Công việc"
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="group-description" className="text-sm font-medium">
          Mô tả <span className="text-slate-400">(không bắt buộc)</span>
        </label>
        <textarea
          id="group-description"
          name="description"
          rows={2}
          maxLength={500}
          defaultValue={group?.description ?? ""}
          placeholder="Mô tả ngắn về nhóm…"
          className="w-full resize-y rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onSuccess}
          className="h-10 rounded-xl border border-indigo-200 px-4 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
        >
          Huỷ
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export function GroupManager({ groups }: { groups: TaskGroupWithCount[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TaskGroupWithCount | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<TaskGroupWithCount | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const close = () => {
    setEditing(null);
    setCreating(false);
    setDeleting(null);
    setDeleteError(null);
  };

  const handleDelete = () => {
    if (!deleting) return;
    setDeleteError(null);
    startDelete(async () => {
      const result: GroupActionState = await deleteGroup(deleting.id);
      if (result.error) {
        setDeleteError(result.error);
        return;
      }
      close();
    });
  };

  return (
    <section
      aria-label="Nhóm công việc"
      className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="group-list"
          className="flex min-w-0 items-center gap-2 rounded-lg text-sm font-semibold text-indigo-700 hover:text-indigo-900"
        >
          <Folder className="size-4 shrink-0" aria-hidden />
          <span>Nhóm công việc</span>
          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
            {groups.length}
          </span>
          <ChevronDown
            className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setCreating(true);
          }}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 px-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
        >
          <Plus className="size-4" aria-hidden />
          Thêm nhóm
        </button>
      </div>

      {open ? (
        <div id="group-list" className="mt-3">
          {groups.length === 0 ? (
            <p className="text-xs text-slate-500">
              Chưa có nhóm nào. Tạo nhóm để phân loại công việc.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {groups.map((group) => (
                <li
                  key={group.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-indigo-950">
                      {group.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {group.description || "Không có mô tả"} · {group.taskCount}{" "}
                      công việc
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(group)}
                      aria-label={`Sửa nhóm ${group.name}`}
                      className="flex size-8 items-center justify-center rounded-lg text-indigo-600 hover:bg-indigo-100"
                    >
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(group)}
                      aria-label={`Xoá nhóm ${group.name}`}
                      className="flex size-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      <Modal open={creating} title="Nhóm mới" onClose={close}>
        <GroupForm
          action={createGroup}
          submitLabel="Tạo nhóm"
          onSuccess={close}
        />
      </Modal>

      <Modal open={editing !== null} title="Sửa nhóm" onClose={close}>
        {editing ? (
          <GroupForm
            action={updateGroup}
            group={editing}
            submitLabel="Lưu thay đổi"
            onSuccess={close}
          />
        ) : null}
      </Modal>

      <Modal
        open={deleting !== null}
        title="Xoá nhóm?"
        onClose={close}
      >
        {deleting ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-600">
              Nhóm{" "}
              <span className="font-medium text-indigo-950">
                “{deleting.name}”
              </span>{" "}
              sẽ bị xoá. Các công việc thuộc nhóm sẽ chuyển về trạng thái chưa
              phân nhóm, không bị xoá.
            </p>
            {deleteError ? (
              <p role="alert" className="text-sm text-red-600">
                {deleteError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={close}
                className="h-10 rounded-xl border border-indigo-200 px-4 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="size-4" aria-hidden />
                )}
                Xoá nhóm
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
