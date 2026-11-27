"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CheckCheck, Headset, Loader2, Send, X } from "lucide-react";
import { getPusherClient, pusherChannels } from "@/lib/pusher-client";
import type { UserRole } from "@/data/schema";

interface SupportMsg {
  _id: string;
  restaurantId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderSide: "restaurant" | "super_admin";
  message: string;
  readBySuperAdmin: boolean;
  readByAdmin: boolean;
  createdAt: string;
}

interface SupportChatWidgetProps {
  restaurantId: string;
  restaurantName: string;
  userRole: UserRole;
  userName: string;
}

const QUICK_PROMPTS = [
  "Need help with menu setup",
  "QR code or table question",
  "Billing & subscription help",
];

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function SupportChatWidget({
  restaurantId,
  restaurantName,
  userRole,
}: SupportChatWidgetProps) {
  const isAdmin =
    userRole === "restaurant_admin" || userRole === "owner" || userRole === "manager";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<SupportMsg[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  const openRef = useRef(open);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const markAsRead = useCallback(async () => {
    try {
      await fetch("/api/support/read", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      setUnreadCount(0);
      setMessages((prev) =>
        prev.map((m) => (m.senderSide === "super_admin" ? { ...m, readByAdmin: true } : m))
      );
    } catch {
      // ignore transient network errors
    }
  }, []);

  const fetchMessages = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await fetch("/api/support/messages", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        messages?: SupportMsg[];
        unreadCount?: number;
      };
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
      if (openRef.current && (data.unreadCount ?? 0) > 0) {
        void markAsRead();
      } else {
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch {
      // ignore transient fetch errors
    } finally {
      setLoading(false);
    }
  }, [isAdmin, markAsRead]);

  // Initial load + realtime Pusher subscription + fallback polling
  useEffect(() => {
    if (!isAdmin) return;
    let active = true;

    const loadInitial = async () => {
      await fetchMessages();
    };
    void loadInitial();

    const pusher = getPusherClient();
    const channelName = pusherChannels.supportRestaurant(restaurantId);

    if (pusher) {
      const channel = pusher.subscribe(channelName);
      channel.bind("pusher:subscription_succeeded", () => {
        if (active) setConnected(true);
      });
      channel.bind("pusher:subscription_error", () => {
        if (active) setConnected(false);
      });

      channel.bind("support:message", (payload: { message?: SupportMsg }) => {
        const msg = payload?.message;
        if (!msg || !active) return;
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
        if (msg.senderSide === "super_admin") {
          if (openRef.current) {
            void markAsRead();
          } else {
            setUnreadCount((c) => c + 1);
          }
        }
      });

      channel.bind(
        "support:read",
        (payload: { readerSide?: "super_admin" | "restaurant" }) => {
          if (payload?.readerSide === "super_admin" && active) {
            setMessages((prev) =>
              prev.map((m) =>
                m.senderSide === "restaurant" ? { ...m, readBySuperAdmin: true } : m
              )
            );
          }
        }
      );

      const fallbackTimer = setInterval(() => {
        void fetchMessages();
      }, 25000);

      return () => {
        active = false;
        channel.unbind_all();
        pusher.unsubscribe(channelName);
        clearInterval(fallbackTimer);
      };
    }

    const pollTimer = setInterval(() => {
      void fetchMessages();
    }, 10000);
    return () => {
      active = false;
      clearInterval(pollTimer);
    };
  }, [isAdmin, restaurantId, fetchMessages, markAsRead]);

  // Auto-scroll to newest message when drawer opens or new message arrives
  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [open, messages.length]);

  if (!isAdmin) return null;

  function toggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      if (next && unreadCount > 0) {
        void markAsRead();
      }
      return next;
    });
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/support/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await res.json()) as { message?: SupportMsg; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to send message");
        return;
      }
      if (data.message) {
        const saved = data.message;
        setMessages((prev) => (prev.some((m) => m._id === saved._id) ? prev : [...prev, saved]));
      }
      setDraft("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          className="w-[360px] max-w-[calc(100vw-2rem)] h-[480px] max-h-[calc(100vh-5.5rem)] rounded-2xl border flex flex-col overflow-hidden shadow-2xl"
          style={{
            background: "var(--stitch-surface-container-lowest)",
            borderColor: "var(--stitch-outline-variant)",
          }}
        >
          {/* Header */}
          <div
            className="px-4 py-3.5 flex items-center justify-between gap-3 shrink-0"
            style={{
              background: "var(--stitch-inverse-surface)",
              color: "var(--stitch-inverse-on-surface)",
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: "var(--stitch-primary)",
                  color: "var(--stitch-on-primary)",
                }}
              >
                <Headset className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold truncate">DinePlus Support</p>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    title={connected ? "Live (Pusher)" : "Synced"}
                    style={{ background: connected ? "#10b981" : "#f59e0b" }}
                  />
                </div>
                <p className="text-[11px] opacity-80 truncate">
                  Direct line to Super Admin · {restaurantName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5"
            style={{ background: "var(--stitch-surface)" }}
          >
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs gap-2 opacity-70">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading conversation…
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{
                    background: "var(--stitch-surface-container)",
                    color: "var(--stitch-primary)",
                  }}
                >
                  <Headset className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: "var(--stitch-on-surface)" }}>
                    Need assistance?
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
                    Message the DinePlus platform team anytime. Replies appear here in real time.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5 mt-1">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-[11px] px-2.5 py-1 rounded-full border transition-colors hover:opacity-80 cursor-pointer"
                      style={{
                        background: "var(--stitch-surface-container-lowest)",
                        borderColor: "var(--stitch-outline-variant)",
                        color: "var(--stitch-on-surface)",
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.senderSide === "restaurant";
                return (
                  <div
                    key={m._id}
                    className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                  >
                    <div
                      className="max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-xs"
                      style={
                        mine
                          ? {
                              background: "var(--stitch-primary)",
                              color: "var(--stitch-on-primary)",
                              borderBottomRightRadius: "4px",
                            }
                          : {
                              background: "var(--stitch-surface-container-lowest)",
                              color: "var(--stitch-on-surface)",
                              border: "1px solid var(--stitch-outline-variant)",
                              borderBottomLeftRadius: "4px",
                            }
                      }
                    >
                      {!mine && (
                        <p
                          className="text-[10px] font-bold uppercase tracking-wider mb-0.5"
                          style={{ color: "var(--stitch-primary)" }}
                        >
                          {m.senderName || "Super Admin"}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words">{m.message}</p>
                    </div>
                    <div
                      className="flex items-center gap-1 mt-0.5 px-1 text-[10px]"
                      style={{ color: "var(--stitch-on-surface-variant)" }}
                    >
                      <span>{mine ? m.senderName : "Platform Support"}</span>
                      <span>·</span>
                      <span>{formatTime(m.createdAt)}</span>
                      {mine &&
                        (m.readBySuperAdmin ? (
                          <CheckCheck className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Check className="w-3 h-3 opacity-60" />
                        ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {error && (
            <div
              className="px-3 py-1.5 text-[11px] shrink-0"
              style={{
                background: "var(--stitch-error-container)",
                color: "var(--stitch-on-error-container)",
              }}
            >
              {error}
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(draft);
            }}
            className="p-2.5 border-t flex items-end gap-2 shrink-0"
            style={{
              background: "var(--stitch-surface-container-lowest)",
              borderColor: "var(--stitch-outline-variant)",
            }}
          >
            <textarea
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(draft);
                }
              }}
              placeholder="Write a message to Super Admin…"
              maxLength={2000}
              className="flex-1 resize-none rounded-xl px-3 py-2 text-xs border focus:outline-none max-h-24"
              style={{
                background: "var(--stitch-surface)",
                borderColor: "var(--stitch-outline-variant)",
                color: "var(--stitch-on-surface)",
              }}
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-opacity disabled:opacity-40 cursor-pointer"
              style={{
                background: "var(--stitch-primary)",
                color: "var(--stitch-on-primary)",
              }}
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={open ? "Close support chat" : "Open support chat with Super Admin"}
        className="relative flex items-center gap-2 px-4 py-3 rounded-full shadow-lg hover:brightness-110 transition-all cursor-pointer"
        style={{
          background: "var(--stitch-primary)",
          color: "var(--stitch-on-primary)",
        }}
      >
        {open ? <X className="w-5 h-5" /> : <Headset className="w-5 h-5" />}
        <span className="text-xs font-semibold hidden sm:inline">
          {open ? "Close" : "Support"}
        </span>
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shadow">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
