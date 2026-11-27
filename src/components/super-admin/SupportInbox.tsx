"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getPusherClient, pusherChannels } from "@/lib/pusher-client";

interface SupportThread {
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  status: string;
  monogram: string;
  lastMessage: string | null;
  lastSenderName: string | null;
  lastSenderSide: "restaurant" | "super_admin" | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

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

function formatTime(iso: string | null) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function SupportInbox({
  initialThreads,
}: {
  initialThreads: SupportThread[];
}) {
  const [threads, setThreads] = useState<SupportThread[]>(initialThreads);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialThreads[0]?.restaurantId ?? null
  );
  const [messages, setMessages] = useState<SupportMsg[]>([]);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [error, setError] = useState<string | null>(null);
  const [pusherLive, setPusherLive] = useState(false);

  const selectedIdRef = useRef(selectedId);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const refreshThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/support/messages", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { threads?: SupportThread[] };
      if (Array.isArray(data.threads)) {
        setThreads(data.threads);
      }
    } catch {
      // ignore
    }
  }, []);

  const markRead = useCallback(async (restaurantId: string) => {
    try {
      await fetch("/api/support/read", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId }),
      });
      setThreads((prev) =>
        prev.map((t) => (t.restaurantId === restaurantId ? { ...t, unreadCount: 0 } : t))
      );
    } catch {
      // ignore
    }
  }, []);

  const fetchThreadMessages = useCallback(
    async (restaurantId: string) => {
      try {
        const res = await fetch(
          `/api/support/messages?restaurantId=${encodeURIComponent(restaurantId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          setError("Could not load conversation.");
          return;
        }
        const data = (await res.json()) as { messages?: SupportMsg[] };
        if (selectedIdRef.current === restaurantId) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
          setLoadedForId(restaurantId);
          setError(null);
          void markRead(restaurantId);
        }
      } catch {
        setError("Network error while loading messages.");
      }
    },
    [markRead]
  );

  // Load thread whenever selectedId changes
  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    const load = async () => {
      if (!active) return;
      await fetchThreadMessages(selectedId);
    };
    void load();
    return () => {
      active = false;
    };
  }, [selectedId, fetchThreadMessages]);

  // Global Super Admin inbox realtime listener
  useEffect(() => {
    const pusher = getPusherClient();
    if (!pusher) {
      const timer = setInterval(() => {
        void refreshThreads();
        if (selectedIdRef.current) void fetchThreadMessages(selectedIdRef.current);
      }, 10000);
      return () => clearInterval(timer);
    }

    const inboxChName = pusherChannels.supportSuperAdmin();
    const inboxCh = pusher.subscribe(inboxChName);
    inboxCh.bind("pusher:subscription_succeeded", () => setPusherLive(true));
    inboxCh.bind("pusher:subscription_error", () => setPusherLive(false));

    inboxCh.bind(
      "support:inbox_updated",
      (payload: { restaurantId?: string; message?: SupportMsg }) => {
        const rid = payload?.restaurantId;
        const msg = payload?.message;
        if (!rid) return;

        if (msg) {
          setThreads((prev) => {
            const next = prev.map((t) => {
              if (t.restaurantId !== rid) return t;
              const isIncoming = msg.senderSide === "restaurant";
              const viewingThis = selectedIdRef.current === rid;
              return {
                ...t,
                lastMessage: msg.message,
                lastSenderName: msg.senderName,
                lastSenderSide: msg.senderSide,
                lastMessageAt: msg.createdAt,
                unreadCount: isIncoming && !viewingThis ? t.unreadCount + 1 : t.unreadCount,
              };
            });
            return [...next].sort((a, b) => {
              if (a.lastMessageAt && b.lastMessageAt) {
                return b.lastMessageAt.localeCompare(a.lastMessageAt);
              }
              if (a.lastMessageAt) return -1;
              if (b.lastMessageAt) return 1;
              return a.restaurantName.localeCompare(b.restaurantName);
            });
          });
        } else {
          void refreshThreads();
        }
      }
    );

    const fallback = setInterval(() => void refreshThreads(), 30000);
    return () => {
      inboxCh.unbind_all();
      pusher.unsubscribe(inboxChName);
      clearInterval(fallback);
    };
  }, [fetchThreadMessages, refreshThreads]);

  // Active thread Pusher subscription
  useEffect(() => {
    if (!selectedId) return;
    const pusher = getPusherClient();
    if (!pusher) return;

    const threadChName = pusherChannels.supportRestaurant(selectedId);
    const threadCh = pusher.subscribe(threadChName);

    threadCh.bind("support:message", (payload: { message?: SupportMsg }) => {
      const msg = payload?.message;
      if (!msg || msg.restaurantId !== selectedId) return;
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      if (msg.senderSide === "restaurant") {
        void markRead(selectedId);
      }
    });

    threadCh.bind(
      "support:read",
      (payload: { readerSide?: "super_admin" | "restaurant" }) => {
        if (payload?.readerSide === "restaurant") {
          setMessages((prev) =>
            prev.map((m) => (m.senderSide === "super_admin" ? { ...m, readByAdmin: true } : m))
          );
        }
      }
    );

    return () => {
      threadCh.unbind_all();
      pusher.unsubscribe(threadChName);
    };
  }, [selectedId, markRead]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, selectedId]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter === "unread" && t.unreadCount === 0) return false;
      if (!q) return true;
      return (
        t.restaurantName.toLowerCase().includes(q) ||
        t.restaurantSlug.toLowerCase().includes(q)
      );
    });
  }, [threads, search, filter]);

  const activeThread = useMemo(
    () => threads.find((t) => t.restaurantId === selectedId) ?? null,
    [threads, selectedId]
  );

  const totalUnread = useMemo(
    () => threads.reduce((sum, t) => sum + t.unreadCount, 0),
    [threads]
  );

  const loadingThread = Boolean(selectedId && loadedForId !== selectedId);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !draft.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/support/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId: selectedId, message: draft.trim() }),
      });
      const data = (await res.json()) as { message?: SupportMsg; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to send reply");
        return;
      }
      if (data.message) {
        const saved = data.message;
        setMessages((prev) => (prev.some((m) => m._id === saved._id) ? prev : [...prev, saved]));
        setThreads((prev) =>
          prev.map((t) =>
            t.restaurantId === selectedId
              ? {
                  ...t,
                  lastMessage: saved.message,
                  lastSenderName: saved.senderName,
                  lastSenderSide: saved.senderSide,
                  lastMessageAt: saved.createdAt,
                }
              : t
          )
        );
      }
      setDraft("");
    } catch {
      setError("Network error sending reply.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-headline-xl-mobile lg:text-headline-xl">Support Chat</h1>
            {totalUnread > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary text-label-sm">
                {totalUnread} unread
              </span>
            )}
          </div>
          <p className="text-body-md text-on-surface-variant">
            Real-time direct support channels with every restaurant admin on DinePlus.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-surface-container text-label-md">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: pusherLive ? "#10b981" : "#f59e0b" }}
          />
          {pusherLive ? "Pusher Realtime Active" : "Auto-Sync Active"}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-14rem)] min-h-[520px]">
        {/* Left: Restaurant Threads */}
        <section className="lg:col-span-4 rounded-lg bg-surface-container-lowest border border-surface-container shadow-card flex flex-col overflow-hidden">
          <div className="p-3 border-b border-surface-container space-y-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurants…"
              className="w-full px-3 py-2 rounded-lg text-body-md bg-surface border border-outline-variant/60 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`px-3 py-1 rounded-full text-label-md transition-colors cursor-pointer ${
                  filter === "all"
                    ? "bg-primary-container text-on-primary-container"
                    : "bg-surface text-on-surface-variant"
                }`}
              >
                All ({threads.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`px-3 py-1 rounded-full text-label-md transition-colors cursor-pointer ${
                  filter === "unread"
                    ? "bg-primary-container text-on-primary-container"
                    : "bg-surface text-on-surface-variant"
                }`}
              >
                Unread ({threads.filter((t) => t.unreadCount > 0).length})
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-surface-container">
            {filteredThreads.length === 0 ? (
              <p className="p-6 text-center text-body-md text-on-surface-variant">
                No matching restaurants.
              </p>
            ) : (
              filteredThreads.map((t) => {
                const active = t.restaurantId === selectedId;
                return (
                  <button
                    key={t.restaurantId}
                    type="button"
                    onClick={() => setSelectedId(t.restaurantId)}
                    className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                      active ? "bg-surface-container" : "hover:bg-surface-container-low"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center text-label-md shrink-0">
                      {t.monogram || t.restaurantName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-label-lg truncate">{t.restaurantName}</p>
                        {t.unreadCount > 0 && (
                          <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-on-primary text-[11px] font-bold flex items-center justify-center shrink-0">
                            {t.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-body-sm text-on-surface-variant truncate mt-0.5">
                        {t.lastMessage
                          ? `${t.lastSenderSide === "super_admin" ? "You: " : ""}${t.lastMessage}`
                          : "No messages yet — start conversation"}
                      </p>
                      {t.lastMessageAt && (
                        <p className="text-[11px] text-on-surface-variant/80 mt-1">
                          {formatTime(t.lastMessageAt)}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Active Conversation */}
        <section className="lg:col-span-8 rounded-lg bg-surface-container-lowest border border-surface-container shadow-card flex flex-col overflow-hidden">
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <span className="material-symbols-outlined text-[40px] text-primary mb-2">
                support_agent
              </span>
              <h2 className="text-headline-sm">Select a restaurant</h2>
              <p className="text-body-md text-on-surface-variant mt-1">
                Choose any restaurant from the left to view messages or send an announcement.
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-surface-container flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-sm shrink-0">
                    {activeThread.monogram || activeThread.restaurantName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-title-md truncate">{activeThread.restaurantName}</h2>
                    <p className="text-body-sm text-on-surface-variant truncate">
                      /{activeThread.restaurantSlug} · {activeThread.status}
                    </p>
                  </div>
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-3 bg-surface">
                {loadingThread ? (
                  <p className="text-center text-body-md text-on-surface-variant py-12">
                    Loading messages…
                  </p>
                ) : messages.length === 0 ? (
                  <div className="text-center py-12 max-w-sm mx-auto">
                    <p className="text-title-md">Start chatting with {activeThread.restaurantName}</p>
                    <p className="text-body-sm text-on-surface-variant mt-1">
                      Messages sent here appear immediately in the restaurant admin&apos;s floating support widget.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isSuperAdmin = m.senderSide === "super_admin";
                    return (
                      <div
                        key={m._id}
                        className={`flex flex-col ${isSuperAdmin ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-body-md shadow-card ${
                            isSuperAdmin
                              ? "bg-primary text-on-primary rounded-br-sm"
                              : "bg-surface-container-lowest border border-surface-container text-on-surface rounded-bl-sm"
                          }`}
                        >
                          {!isSuperAdmin && (
                            <p className="text-label-sm uppercase text-primary mb-0.5">
                              {m.senderName} ({m.senderRole})
                            </p>
                          )}
                          <p className="whitespace-pre-wrap break-words">{m.message}</p>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 px-1 text-[11px] text-on-surface-variant">
                          <span>{isSuperAdmin ? "You" : m.senderName}</span>
                          <span>·</span>
                          <span>{formatTime(m.createdAt)}</span>
                          {isSuperAdmin && (
                            <span>· {m.readByAdmin ? "Seen" : "Sent"}</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {error && (
                <div className="px-4 py-2 bg-error-container text-on-error-container text-body-sm">
                  {error}
                </div>
              )}

              <form
                onSubmit={handleSend}
                className="p-3.5 border-t border-surface-container flex items-end gap-2.5 bg-surface-container-lowest"
              >
                <textarea
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend(e);
                    }
                  }}
                  placeholder={`Reply to ${activeThread.restaurantName}…`}
                  maxLength={2000}
                  className="flex-1 resize-none rounded-xl px-3.5 py-2.5 text-body-md bg-surface border border-outline-variant/60 focus:outline-none max-h-28"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-label-lg disabled:opacity-40 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  {sending ? "Sending…" : "Send"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
