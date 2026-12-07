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
  PlusIcon,
  Code2,
  Palette,
  Layers,
  Rocket,
  Sparkles,
  ChevronDown,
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
  subtitle = "Hi, what's your plan for today?",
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
      {/* Blurred blue-violet moon horizon. */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[62%] h-[860px] w-[1500px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(169,150,255,0.9)_0%,rgba(105,112,255,0.5)_36%,rgba(48,56,180,0.14)_60%,transparent_78%)] blur-[70px]" />
        <div className="absolute left-1/2 top-[70%] h-[520px] w-[980px] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(120,140,255,0.35),transparent_72%)] blur-[80px]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center px-6 pb-10 pt-[10vh]">
        <div className="text-center">
          <h1 className="text-5xl font-semibold tracking-tight text-white drop-shadow-sm">{title}</h1>
          <p className="mt-3 text-[15px] text-neutral-300">{subtitle}</p>
        </div>

        {/* AionUi-style agent/model toolbar. */}
        <div className="mt-7 flex w-full items-center gap-2 overflow-x-auto rounded-full border border-white/10 bg-black/50 px-2 py-1.5 backdrop-blur-md">
          <button className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] text-white">
            <Sparkles className="h-3.5 w-3.5" /> Codex <ChevronDown className="h-3 w-3 text-white/60" />
          </button>
          <div className="h-4 w-px shrink-0 bg-white/10" />
          {quickActions.slice(0, 6).map((action) => (
            <button
              key={action.label}
              title={action.label}
              onClick={action.onClick}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
            >
              {action.icon}
            </button>
          ))}
        </div>

        <div className="mt-3 w-full">
          <div className="rounded-2xl border border-white/10 bg-black/60 backdrop-blur-md">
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
              placeholder="Send a message, upload files, or create a task..."
              className={cn(
                "w-full px-4 py-3 resize-none border-none",
                "bg-transparent text-white text-[15px]",
                "focus-visible:ring-0 focus-visible:ring-offset-0",
                "placeholder:text-neutral-400 min-h-[48px]"
              )}
              style={{ overflow: "hidden" }}
            />

            <div className="flex items-center justify-between gap-3 px-3 pb-3">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" title="Add files">
                  <PlusIcon className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" className="text-white/70 hover:bg-white/10" title="Attach">
                  <Paperclip className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-[12px] text-white/70">
                  Codex <ChevronDown className="h-3 w-3" />
                </span>
                <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-[12px] text-white/70">
                  YOLO <ChevronDown className="h-3 w-3" />
                </span>
                <Button
                  onClick={send}
                  disabled={!message.trim() || busy}
                  className="grid h-9 w-9 place-items-center rounded-full bg-white text-black hover:bg-white/90 disabled:opacity-40"
                  title="Send"
                >
                  <ArrowUpIcon className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* AionUi-style assistant cards. */}
        <div className="mt-4 grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
          {quickActions.map((action) => (
            <QuickCard key={action.label} icon={action.icon} label={action.label} onClick={action.onClick} />
          ))}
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

function QuickCard({ icon, label, onClick }: QuickActionProps) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/50 px-3 py-3 text-left text-white/80 backdrop-blur-md hover:bg-white/10"
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-white">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-[12px] font-medium text-white">{label}</span>
        <span className="block truncate text-[10px] text-white/50">Start a task</span>
      </span>
    </button>
  );
}
