"use client";

import * as React from "react";
import {
  AlertTriangle,
  Bot,
  HeartHandshake,
  Send,
  ShieldAlert,
  Trash2,
  Wind,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useWellnessStore } from "./wellness-store";

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  safetyFlag: string;
  provider?: string;
}

interface MemoryItem {
  id: string;
  memoryKey: string;
  summary: string;
}

interface QuotaState {
  userUsed: number;
  userLimit: number;
  globalUsed: number;
  globalLimit: number;
}

const LOCAL_CHATS_KEY = "aaroh_companion_chats_v1";
const LOCAL_MEMORIES_KEY = "aaroh_companion_memories_v1";

export function CompanionView() {
  const t = useTranslations("wellnessApp.companion");
  const locale = useLocale() as "en" | "hi" | "mr";
  const { pushToast } = useToast();
  const { mode, aiMemoryOptIn, setAiMemoryOptIn, wipeAiMemory } =
    useWellnessStore();

  const [messages, setMessages] = React.useState<ChatMessageItem[]>([]);
  const [memories, setMemories] = React.useState<MemoryItem[]>([]);
  const [providerName, setProviderName] = React.useState<string>("ollama");
  const [quota, setQuota] = React.useState<QuotaState>({
    userUsed: 0,
    userLimit: 25,
    globalUsed: 0,
    globalLimit: 500,
  });

  const [inputText, setInputText] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const [outageNotice, setOutageNotice] = React.useState<string | null>(null);
  const [quotaNotice, setQuotaNotice] = React.useState<string | null>(null);

  const persistLocal = React.useCallback(
    (nextChats: ChatMessageItem[], nextMemories: MemoryItem[]) => {
      if (mode !== "local_preview" || typeof window === "undefined") return;
      try {
        window.localStorage.setItem(LOCAL_CHATS_KEY, JSON.stringify(nextChats));
        window.localStorage.setItem(
          LOCAL_MEMORIES_KEY,
          JSON.stringify(nextMemories)
        );
      } catch {
        // ignore storage quota
      }
    },
    [mode]
  );

  React.useEffect(() => {
    let active = true;
    async function load() {
      const [compRes, privRes] = await Promise.all([
        fetch("/api/app/companion"),
        fetch("/api/app/privacy"),
      ]);
      const compJson = (await compRes.json()) as {
        provider?: string;
        quota?: QuotaState;
        messages?: ChatMessageItem[];
      };
      const privJson = (await privRes.json()) as {
        memoryItems?: MemoryItem[];
      };

      if (!active) return;
      if (compJson.provider) setProviderName(compJson.provider);
      if (compJson.quota) setQuota(compJson.quota);

      if (mode === "local_preview") {
        try {
          const rawC = window.localStorage.getItem(LOCAL_CHATS_KEY);
          const rawM = window.localStorage.getItem(LOCAL_MEMORIES_KEY);
          if (rawC) setMessages(JSON.parse(rawC) as ChatMessageItem[]);
          if (rawM) setMemories(JSON.parse(rawM) as MemoryItem[]);
        } catch {
          // ignore
        }
        return;
      }

      setMessages(compJson.messages ?? []);
      setMemories(privJson.memoryItems ?? []);
    }

    void load();
    return () => {
      active = false;
    };
  }, [mode]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || streaming) return;

    setOutageNotice(null);
    setQuotaNotice(null);

    const userMsg: ChatMessageItem = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      safetyFlag: "none",
    };

    const assistantId = crypto.randomUUID();
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText("");
    setStreaming(true);

    try {
      const res = await fetch("/api/app/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          locale,
          localMemoryOptIn: aiMemoryOptIn,
          localMemorySummaries: aiMemoryOptIn
            ? memories.map((m) => m.summary)
            : [],
        }),
      });

      if (!res.ok || !res.body) {
        const errJson = (await res.json().catch(() => ({}))) as {
          code?: string;
          message?: string;
          quota?: QuotaState;
        };
        if (errJson.quota) setQuota(errJson.quota);

        if (
          errJson.code === "USER_QUOTA_EXCEEDED" ||
          errJson.code === "GLOBAL_QUOTA_EXCEEDED"
        ) {
          setQuotaNotice(errJson.message ?? t("quotaExceededBody"));
        } else {
          setOutageNotice(errJson.message ?? t("providerOutageBody"));
        }
        persistLocal(nextHistory, memories);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamedText = "";
      let safetyFlag = "none";
      let usedProvider = providerName;
      let nextMemories = memories;

      const draftMsg: ChatMessageItem = {
        id: assistantId,
        role: "assistant",
        content: "",
        safetyFlag: "none",
      };
      setMessages([...nextHistory, draftMsg]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line) as {
            type: string;
            text?: string;
            provider?: string;
            safetyFlag?: string;
            quota?: QuotaState;
            memorySaved?: { memoryKey: string; summary: string } | null;
          };

          if (evt.type === "meta") {
            if (evt.safetyFlag) safetyFlag = evt.safetyFlag;
            if (evt.provider) usedProvider = evt.provider;
            if (evt.quota) setQuota(evt.quota);
          } else if (evt.type === "chunk" && evt.text) {
            streamedText += evt.text;
            setMessages([
              ...nextHistory,
              {
                id: assistantId,
                role: "assistant",
                content: streamedText,
                safetyFlag,
                provider: usedProvider,
              },
            ]);
          } else if (evt.type === "done" && evt.memorySaved) {
            const exists = nextMemories.some(
              (m) => m.memoryKey === evt.memorySaved!.memoryKey
            );
            nextMemories = exists
              ? nextMemories.map((m) =>
                  m.memoryKey === evt.memorySaved!.memoryKey
                    ? { ...m, summary: evt.memorySaved!.summary }
                    : m
                )
              : [
                  ...nextMemories,
                  {
                    id: crypto.randomUUID(),
                    memoryKey: evt.memorySaved.memoryKey,
                    summary: evt.memorySaved.summary,
                  },
                ];
            setMemories(nextMemories);
          }
        }
      }

      const completedHistory = [
        ...nextHistory,
        {
          id: assistantId,
          role: "assistant" as const,
          content: streamedText,
          safetyFlag,
          provider: usedProvider,
        },
      ];
      setMessages(completedHistory);
      persistLocal(completedHistory, nextMemories);
    } catch {
      setOutageNotice(t("providerOutageBody"));
    } finally {
      setStreaming(false);
    }
  };

  const handleDeleteAllChats = async () => {
    await fetch("/api/app/companion", { method: "DELETE" });
    setMessages([]);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(LOCAL_CHATS_KEY);
      } catch {
        // ignore
      }
    }
    pushToast({ title: t("chatsDeletedToast"), tone: "success" });
  };

  const handleDeleteMemoryItem = async (id: string) => {
    await fetch(`/api/app/privacy?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const next = memories.filter((m) => m.id !== id);
    setMemories(next);
    persistLocal(messages, next);
  };

  const handleWipeMemories = async () => {
    await wipeAiMemory();
    setMemories([]);
    persistLocal(messages, []);
    pushToast({ title: t("memoryWipedToast"), tone: "success" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="gap-1.5">
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              {t("identityBadge")}
            </Badge>
            <Badge variant="neutral">
              {t("providerLabel", { provider: providerName })}
            </Badge>
            <Badge variant="neutral">
              {t("quotaLabel", {
                used: quota.userUsed,
                limit: quota.userLimit,
              })}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#253342]">
            {t("pageSubtitle")}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDeleteAllChats}
          className="gap-2 text-rose-700 hover:bg-rose-50"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t("deleteAllChatsButton")}</span>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Streaming Chat Column */}
        <Card className="flex flex-col border-stone-200 bg-white lg:col-span-8">
          <CardHeader className="border-b border-stone-100 pb-4">
            <CardTitle className="text-base font-semibold">
              {t("chatCardTitle")}
            </CardTitle>
            <CardDescription>{t("chatCardDesc")}</CardDescription>
          </CardHeader>

          <CardContent className="flex grow flex-col justify-between gap-4 pt-5">
            <div
              aria-live="polite"
              className="max-h-[440px] min-h-[260px] space-y-4 overflow-y-auto pr-1"
            >
              {messages.length === 0 ? (
                <EmptyState
                  title={t("emptyTitle")}
                  description={t("emptyBody")}
                />
              ) : (
                messages.map((msg) => {
                  const isCrisisOrAbuse =
                    msg.safetyFlag === "crisis" || msg.safetyFlag === "abuse";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                          msg.role === "user"
                            ? "bg-[#090d12] text-white"
                            : isCrisisOrAbuse
                              ? "border border-rose-300 bg-rose-50 text-rose-950"
                              : "border border-stone-200 bg-[#f8fafc] text-[#090d12]"
                        }`}
                      >
                        {isCrisisOrAbuse && (
                          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-800 uppercase">
                            <ShieldAlert
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>{t("crisisBannerHeading")}</span>
                          </div>
                        )}
                        {msg.content}
                        {isCrisisOrAbuse && (
                          <div className="mt-3 border-t border-rose-200 pt-2">
                            <Link
                              href="/crisis"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-900 underline"
                            >
                              <HeartHandshake
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>{t("openCrisisDirectory")}</span>
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {outageNotice && (
              <Alert variant="warning">
                <AlertTitle className="flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  {t("providerOutageTitle")}
                </AlertTitle>
                <AlertDescription className="text-xs">
                  {outageNotice}
                </AlertDescription>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                  <Link href="/app/exercises" className="underline">
                    <Wind className="mr-1 inline h-3.5 w-3.5" />
                    {t("fallbackBreathe")}
                  </Link>
                  <Link href="/crisis" className="underline">
                    {t("openCrisisDirectory")}
                  </Link>
                </div>
              </Alert>
            )}

            {quotaNotice && (
              <Alert variant="info">
                <AlertTitle>{t("quotaExceededTitle")}</AlertTitle>
                <AlertDescription className="text-xs">
                  {quotaNotice}
                </AlertDescription>
              </Alert>
            )}

            <form
              onSubmit={handleSend}
              className="flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:items-end"
            >
              <div className="grow">
                <label htmlFor="companion-input" className="sr-only">
                  {t("inputLabel")}
                </label>
                <Textarea
                  id="companion-input"
                  rows={2}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={t("inputPlaceholder")}
                  disabled={streaming}
                />
              </div>
              <Button
                type="submit"
                disabled={streaming || !inputText.trim()}
                className="gap-2 sm:h-11"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{streaming ? t("sending") : t("send")}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Separated Opt-In Memory Panel */}
        <Card className="border-stone-200 bg-white lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              {t("memoryCardTitle")}
            </CardTitle>
            <CardDescription>{t("memoryCardDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-start gap-2.5 rounded-xl border border-stone-200 bg-[#f8fafc] p-3 text-xs leading-relaxed text-[#090d12]">
              <Checkbox
                checked={aiMemoryOptIn}
                onChange={(e) => setAiMemoryOptIn(e.target.checked)}
                className="mt-0.5"
              />
              <span>{t("memoryOptInLabel")}</span>
            </label>

            {memories.length === 0 ? (
              <p className="text-xs text-[#4d5e68]">{t("memoryEmpty")}</p>
            ) : (
              <ul className="space-y-2">
                {memories.map((mem) => (
                  <li
                    key={mem.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 text-xs text-[#253342]"
                  >
                    <span>{mem.summary}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteMemoryItem(mem.id)}
                      aria-label={t("deleteOneMemory")}
                      className="shrink-0 text-rose-700 hover:text-rose-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleWipeMemories}
              className="w-full"
            >
              {t("wipeMemoryButton")}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
