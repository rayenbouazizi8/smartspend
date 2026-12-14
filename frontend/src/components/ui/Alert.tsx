import type { ReactNode } from "react";
import Icon, { type IconName } from "./Icon";

type Tone = "info" | "warning" | "error" | "success";

const TONES: Record<Tone, { box: string; icon: IconName }> = {
  info: { box: "bg-brand-50 text-brand-700 ring-brand-100", icon: "info" },
  warning: { box: "bg-amber-50 text-amber-800 ring-amber-200", icon: "alert" },
  error: { box: "bg-red-50 text-red-700 ring-red-200", icon: "alert" },
  success: { box: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: "check" },
};

interface AlertProps {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
}

export default function Alert({ tone = "info", title, children }: AlertProps) {
  const style = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex gap-3 rounded-xl p-4 text-sm ring-1 ring-inset ${style.box}`}
    >
      <Icon name={style.icon} className="mt-0.5 size-5 shrink-0" />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="opacity-90">{children}</div>}
      </div>
    </div>
  );
}
