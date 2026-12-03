"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

type ToastVariant = "success" | "error";

interface ToastPayload {
  title?: string;
  message: string;
  variant?: ToastVariant;
}

interface ToastState extends ToastPayload {
  id: number;
}

interface ToastContextValue {
  showToast: (payload: ToastPayload) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const EXIT_DURATION_MS = 300;
const AUTO_DISMISS_MS = 4000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [phase, setPhase] = useState<"entering" | "visible" | "leaving">(
    "entering"
  );

  const rafRef = useRef<number | null>(null);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAllTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    if (unmountTimerRef.current) {
      clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clearAllTimers();
    setPhase("leaving");
    unmountTimerRef.current = setTimeout(() => {
      setToast(null);
      unmountTimerRef.current = null;
    }, EXIT_DURATION_MS);
  }, [clearAllTimers]);

  const showToast = useCallback(
    ({ title, message, variant = "success" }: ToastPayload) => {
      clearAllTimers();
      setPhase("entering");
      setToast({ id: Date.now(), title, message, variant });

      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = requestAnimationFrame(() => {
          setPhase("visible");
        });
      });

      dismissTimerRef.current = setTimeout(() => {
        setPhase("leaving");
        unmountTimerRef.current = setTimeout(() => {
          setToast(null);
          unmountTimerRef.current = null;
        }, EXIT_DURATION_MS);
      }, AUTO_DISMISS_MS);
    },
    [clearAllTimers]
  );

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const phaseClasses =
    phase === "visible"
      ? "opacity-100 translate-y-0 scale-100 duration-400 ease-out"
      : phase === "entering"
        ? "opacity-0 -translate-y-3 scale-[0.98] duration-400 ease-out pointer-events-none"
        : "opacity-0 -translate-y-2 scale-[0.98] duration-300 ease-in pointer-events-none";

  const isError = toast?.variant === "error";

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 left-5 sm:left-auto sm:w-full sm:max-w-md z-50 transition-all ${phaseClasses}`}
        >
          <div
            className={`flex items-start justify-between gap-3.5 px-4 py-3.5 rounded-2xl bg-white border border-l-4 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ${
              isError
                ? "border-red-200/90 border-l-red-500"
                : "border-zinc-200/90 border-l-emerald-500"
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  isError
                    ? "bg-red-50 text-red-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {isError ? (
                  <AlertCircle className="w-4 h-4 stroke-[2.2]" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />
                )}
              </div>

              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-zinc-900">
                  {toast.title || (isError ? "Revisa este aviso" : "Listo")}
                </p>
                <p className="text-xs font-medium text-slate-600 leading-relaxed break-words">
                  {toast.message}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={dismiss}
              aria-label="Cerrar notificación"
              className="p-1.5 text-slate-400 hover:text-zinc-800 hover:bg-zinc-100 rounded-xl transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast debe usarse dentro de ToastProvider");
  }
  return ctx;
}