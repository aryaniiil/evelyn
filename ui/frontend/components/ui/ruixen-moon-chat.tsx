"use client";

import { useState, useRef, useEffect, useCallback, type ReactNode } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ImageIcon,
  FileUp,
  MonitorIcon,
  CircleUserRound,
  ArrowUpIcon,
  Paperclip,
  Code2,
  Palette,
  Layers,
  Rocket,
} from "lucide-react";

interface AutoResizeProps {
  minHeight: number;
  maxHeight?: number;
}

function useAutoResizeTextarea({ minHeight, maxHeight }: AutoResizeProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      if (reset) {
        textarea.style.height = `${minHeight}px`;
        return;
      }

      textarea.style.height = `${minHeight}px`;
      const newHeight = Math.max(
        minHeight,
        Math.min(textarea.scrollHeight, maxHeight ?? Infinity)
      );
      textarea.style.height = `${newHeight}px`;
    },
    [minHeight, maxHeight]
  );

  useEffect(() => {
    if (textareaRef.current) textareaRef.current.style.height = `${minHeight}px`;
  }, [minHeight]);

  return { textareaRef, adjustHeight };
}

export interface QuickActionItem {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
}

export interface RuixenMoonChatProps {
  onSend?: (message: string) => void;
  title?: string;
  subtitle?: string;
  quickActions?: QuickActionItem[];
  busy?: boolean;
}

const DEFAULT_ACTIONS: QuickActionItem[] = [
  { label: "Generate Code", icon: <Code2 className="w-4 h-4" /> },
  { label: "Launch App", icon: <Rocket className="w-4 h-4" /> },
  { label: "UI Components", icon: <Layers className="w-4 h-4" /> },
  { label: "Theme Ideas", icon: <Palette className="w-4 h-4" /> },
  { label: "User Dashboard", icon: <CircleUserRound className="w-4 h-4" /> },
  { label: "Landing Page", icon: <MonitorIcon className="w-4 h-4" /> },
  { label: "Upload Docs", icon: <FileUp className="w-4 h-4" /> },
  { label: "Image Assets", icon: <ImageIcon className="w-4 h-4" /> },
];

export default function RuixenMoonChat({
  onSend,
  title = "Evelyn",
  subtitle = "Build something amazing — just start typing below.",
  quickActions = DEFAULT_ACTIONS,
  busy = false,
}: RuixenMoonChatProps) {
  const [message, setMessage] = useState("");
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 48,
    maxHeight: 150,
  });

  const send = () => {
    const text = message.trim();
    if (!text || busy) return;
    onSend?.(text);
    setMessage("");
    adjustHeight(true);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#08080c] flex flex-col items-center">
      {/* Blurred blue-violet moon horizon. No hard edge; fades to transparent at the bottom. */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[62%] h-[860px] w-[1500px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(169,150,255,0.9)_0%,rgba(105,112,255,0.5)_36%,rgba(48,56,180,0.14)_60%,transparent_78%)] blur-[70px]" />
        <div className="absolute left-1/2 top-[70%] h-[520px] w-[980px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(120,140,255,0.35),transparent_72%)] blur-[80px]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center px-6 pb-10 pt-[11vh]">
        <div className="text-center">
          <h1 className="text-5xl font-semibold tracking-tight text-white drop-shadow-sm">{title}</h1>
          <p className="mt-3 text-[15px] text-neutral-300">{subtitle}</p>
        </div>

        <div className="mt-7 w-full">
        <div className="relative bg-black/60 backdrop-blur-md rounded-xl border border-white/10">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              adjustHeight();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Type your request..."
            className={cn(
              "w-full px-4 py-3 resize-none border-none",
              "bg-transparent text-white text-sm",
              "focus-visible:ring-0 focus-visible:ring-offset-0",
              "placeholder:text-neutral-400 min-h-[48px] text-[15px]"
            )}
            style={{ overflow: "hidden" }}
          />

          <div className="flex items-center justify-between p-3">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
              <Paperclip className="w-4 h-4" />
            </Button>
            <div className="flex items-center gap-2">
              <Button
                onClick={send}
                disabled={!message.trim() || busy}
                className={cn(
                  "flex items-center gap-1 px-3 py-2 rounded-lg transition-colors",
                  "bg-neutral-700 text-neutral-200 hover:bg-neutral-600 disabled:cursor-not-allowed disabled:opacity-50"
                )}
              >
                <ArrowUpIcon className="w-4 h-4" />
                <span className="sr-only">Send</span>
              </Button>
            </div>
          </div>
        </div>

          <div className="flex items-center justify-center flex-wrap gap-3 mt-5">
            {quickActions.map((action) => (
              <QuickAction key={action.label} icon={action.icon} label={action.label} onClick={action.onClick} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface QuickActionProps {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
}

function QuickAction({ icon, label, onClick }: QuickActionProps) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      className="flex items-center gap-2 rounded-full border-white/10 bg-black/50 text-neutral-300 hover:text-white hover:bg-white/10"
    >
      {icon}
      <span className="text-[13px]">{label}</span>
    </Button>
  );
}
