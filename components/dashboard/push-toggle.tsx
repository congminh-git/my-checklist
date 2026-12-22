"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

type PushState = {
  enabled: boolean;
  configured: boolean;
  publicKey: string | null;
};

export function PushToggle({
  variant = "button",
}: {
  variant?: "button" | "menu";
}) {
  const [state, setState] = useState<PushState>({
    enabled: false,
    configured: false,
    publicKey: null,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/push/config")
      .then((res) => res.json())
      .then((data: { enabled: boolean; publicKey: string | null }) => {
        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            configured: data.enabled,
            publicKey: data.publicKey,
            enabled: false,
          }));
        }
      })
      .catch(() => {
        if (!cancelled) setError("Không tải được cấu hình thông báo.");
      });
    fetch("/api/push/subscribe")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { subscribed: boolean } | null) => {
        if (!cancelled && data) {
          setState((prev) => ({ ...prev, enabled: data.subscribed }));
        }
      })
      .catch(() => {
        // Không quan trọng: vẫn cho user bật lại nếu API lỗi tạm thời.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggle() {
    setError(null);
    if (!state.configured || !state.publicKey) {
      setError("Web Push chưa được cấu hình (thiếu VAPID keys).");
      return;
    }
    if (typeof Notification === "undefined" || !("serviceWorker" in navigator)) {
      setError("Trình duyệt này chưa hỗ trợ Web Push.");
      return;
    }

    setBusy(true);
    try {
      if (state.enabled) {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(subscription.toJSON()),
          });
          await subscription.unsubscribe();
        }
        setState((prev) => ({ ...prev, enabled: false }));
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setError("Bạn chưa cấp quyền thông báo cho trình duyệt.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(state.publicKey).buffer as ArrayBuffer,
      });
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) {
        await subscription.unsubscribe();
        throw new Error("Không thể lưu đăng ký thông báo.");
      }
      setState((prev) => ({ ...prev, enabled: true }));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không thể bật thông báo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={busy || !state.configured}
        title={
          state.configured
            ? state.enabled
              ? "Tắt nhắc hạn chót lúc 9h sáng"
              : "Bật nhắc hạn chót lúc 9h sáng"
            : "Web Push chưa được cấu hình"
        }
        className={
          variant === "menu"
            ? "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
            : "flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-indigo-200 bg-white px-3 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : state.enabled ? (
          <Bell className="size-4" aria-hidden />
        ) : (
          <BellOff className="size-4" aria-hidden />
        )}
        {variant === "menu" ? (
          <span>{state.enabled ? "Đã bật nhắc 9h" : "Bật nhắc 9h"}</span>
        ) : (
          <>
            <span className="sm:hidden">{state.enabled ? "Đã bật" : "Nhắc 9h"}</span>
            <span className="hidden sm:inline">
              {state.enabled ? "Đã bật nhắc" : "Bật nhắc 9h"}
            </span>
          </>
        )}
      </button>
      {error ? (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
