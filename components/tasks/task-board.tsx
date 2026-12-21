"use client";

import { useState, useTransition } from "react";
import type { Task } from "@/lib/db/schema";
import { ClipboardList, Loader2, Plus, Trash2 } from "lucide-react";
import { TaskCard } from "@/components/tasks/task-card";
import { TaskForm } from "@/components/tasks/task-form";
import { Modal } from "@/components/ui/modal";
import {
  createTask,
  deleteTask,
  updateTask,
  type TaskActionState,
} from "@/app/actions/tasks";

export function TaskBoard({
  tasks,
  groups,
}: {
  tasks: Task[];
  groups: { id: string; name: string }[];
}) {
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const groupNames = new Map(groups.map((group) => [group.id, group.name]));

  const closeCreate = () => setCreating(false);
  const closeEdit = () => {
    setSelected(null);
    setConfirmingDelete(false);
    setDeleteError(null);
  };

  const handleDelete = () => {
    if (!selected) return;
    setDeleteError(null);
    startDelete(async () => {
      const result: TaskActionState = await deleteTask(selected.id);
      if (result.error) {
        setDeleteError(result.error);
        return;
      }
      closeEdit();
    });
  };

  return (
    <section className="flex flex-col gap-3 pb-24" aria-label="Công việc">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-indigo-700">
          {tasks.length} công việc
        </h2>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-4 py-12 text-center">
          <ClipboardList className="size-8 text-indigo-400" aria-hidden />
          <p className="text-sm font-medium text-slate-600">
            Chưa có công việc nào
          </p>
          <p className="text-xs text-slate-500">
            Thêm một công việc mới, hoặc chọn bộ lọc khác.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard
                task={task}
                groupName={task.groupId ? groupNames.get(task.groupId) : undefined}
                onOpen={setSelected}
              />
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => setCreating(true)}
        aria-label="Thêm việc"
        className="fab-bounce fixed bottom-6 right-5 z-20 flex size-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-300 transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 sm:bottom-8 sm:right-8"
      >
        <Plus className="size-7" aria-hidden />
      </button>

      <Modal open={creating} title="Việc mới" onClose={closeCreate}>
        <TaskForm
          action={createTask}
          groups={groups}
          submitLabel="Tạo việc"
          onSuccess={closeCreate}
        />
      </Modal>

      <Modal
        open={selected !== null}
        title={confirmingDelete ? "Xoá công việc?" : "Chi tiết công việc"}
        onClose={closeEdit}
      >
        {selected && !confirmingDelete ? (
          <div className="flex flex-col gap-4">
            <TaskForm
              action={updateTask}
              task={selected}
              groups={groups}
              submitLabel="Lưu thay đổi"
              onSuccess={closeEdit}
            />
            <div className="border-t border-indigo-100 pt-3">
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 className="size-4" aria-hidden />
                Xoá công việc
              </button>
            </div>
          </div>
        ) : null}

        {selected && confirmingDelete ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-600">
              Công việc{" "}
              <span className="font-medium text-indigo-950">
                “{selected.title}”
              </span>{" "}
              sẽ bị xoá vĩnh viễn. Không thể hoàn tác.
            </p>
            {deleteError ? (
              <p role="alert" className="text-sm text-red-600">
                {deleteError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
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
                Xoá
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
