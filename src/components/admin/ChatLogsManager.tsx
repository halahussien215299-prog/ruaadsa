"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Bot,
  Search,
  RefreshCw,
  Trash2,
  MessageSquare,
  User,
  Clock,
  AlertCircle,
} from "lucide-react";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface ChatSessionItem {
  _id: string;
  sessionId: string;
  messages: ChatMsg[];
  provider?: string;
  messageCount: number;
  lastMessageAt: string;
}

export function ChatLogsManager() {
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const url = new URL("/api/admin/chat-logs", window.location.origin);
      if (search.trim()) url.searchParams.set("search", search.trim());
      url.searchParams.set("_t", Date.now().toString());

      const res = await fetch(url.toString(), { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        const list: ChatSessionItem[] = data.sessions || [];
        setSessions(list);
        if (list.length > 0 && !selectedId) {
          setSelectedId(list[0].sessionId);
        }
      } else {
        setError(data.message || "تعذر تحميل سجل المحادثات");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, [search, selectedId]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleDelete = async (sessionId: string) => {
    if (!confirm("هل تريد حذف هذه المحادثة؟")) return;
    try {
      const res = await fetch(
        `/api/admin/chat-logs?sessionId=${encodeURIComponent(sessionId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
        if (selectedId === sessionId) setSelectedId(null);
      }
    } catch {
      // ignore
    }
  };

  const activeSession = sessions.find((s) => s.sessionId === selectedId);

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-[#ECE8F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[#15101E] flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#56138A]" />
            <span>سجل محادثات العملاء مع «رقمنة»</span>
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            تصفح كل أسئلة الزوار والردود التي أرسلها شات بوت «رقمنة» لحظياً.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في الرسائل..."
              className="pl-8 pr-3 py-2 rounded-xl border border-[#D5CBE3] text-xs w-48 sm:w-60 focus:outline-none focus:border-[#56138A]"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
            className="p-2 rounded-xl border border-[#ECE8F2] text-[#56138A] hover:bg-slate-50"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Split View: Sessions List + Conversation Thread */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Sessions List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#ECE8F2] overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-[#ECE8F2] bg-[#FAF9FC] text-xs font-black text-[#15101E]">
            المحادثات المسجلة ({sessions.length})
          </div>
          <div className="max-h-[520px] overflow-y-auto divide-y divide-[#ECE8F2]">
            {loading ? (
              <div className="p-6 text-center text-xs text-gray-400">
                جارٍ التحميل...
              </div>
            ) : sessions.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">
                لا توجد محادثات مسجلة حتى الآن.
              </div>
            ) : (
              sessions.map((s) => {
                const firstUserMsg =
                  s.messages.find((m) => m.role === "user")?.content ||
                  "محادثة";
                const isSelected = s.sessionId === selectedId;
                return (
                  <div
                    key={s.sessionId}
                    onClick={() => setSelectedId(s.sessionId)}
                    className={`p-3.5 cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                      isSelected ? "bg-[#F5EEFA]" : "hover:bg-[#FAF9FC]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#15101E] truncate">
                        {firstUserMsg}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-[#6B7280]">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {s.messageCount || s.messages.length} رسالة
                        </span>
                        <span>•</span>
                        <span>
                          {new Date(s.lastMessageAt).toLocaleDateString(
                            "ar-SA",
                            {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(s.sessionId);
                      }}
                      className="p-1 text-red-400 hover:text-red-600 rounded"
                      title="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#ECE8F2] overflow-hidden shadow-xs flex flex-col">
          <div className="px-5 py-3 border-b border-[#ECE8F2] bg-[#FAF9FC] flex items-center justify-between">
            <span className="text-xs font-black text-[#15101E]">
              تفاصيل المحادثة
            </span>
            {activeSession && (
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F5EEFA] text-[#56138A]">
                المحرك: {activeSession.provider || "AI"}
              </span>
            )}
          </div>

          <div className="p-5 space-y-3 max-h-[520px] overflow-y-auto bg-[#FAF9FC]/50 flex-1">
            {!activeSession ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400 py-16">
                اختر محادثة من القائمة لعرض تفاصيلها
              </div>
            ) : (
              activeSession.messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-start" : "items-end"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1 text-[10px] font-bold text-[#6B7280]">
                    {m.role === "user" ? (
                      <>
                        <User className="w-3 h-3 text-[#56138A]" />
                        <span>العميل</span>
                      </>
                    ) : (
                      <>
                        <Bot className="w-3 h-3 text-[#C99726]" />
                        <span>رقمنة</span>
                      </>
                    )}
                  </div>
                  <div
                    dir="auto"
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      m.role === "user"
                        ? "bg-[#56138A] text-white"
                        : "bg-white border border-[#ECE8F2] text-[#15101E]"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
