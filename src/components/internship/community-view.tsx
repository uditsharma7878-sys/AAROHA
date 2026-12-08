"use client";

import * as React from "react";
import { Flag, Lightbulb, Lock, MessageSquare, ThumbsUp } from "lucide-react";
import { useTranslations } from "next-intl";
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
import { Input, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type {
  CommunityPostRecord,
  CommunityTopic,
} from "@/modules/internship/types";

const TOPICS: readonly { value: "all" | CommunityTopic; label: string }[] = [
  { value: "all", label: "All Topics" },
  { value: "ethics", label: "Ethics" },
  { value: "study_notes", label: "Study Notes" },
  { value: "case_discussion", label: "Fictional Case Discussion" },
  { value: "research_methods", label: "Research Methods" },
];

export function CommunityView() {
  const t = useTranslations("internshipPortal.community");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [forbiddenMessage, setForbiddenMessage] = React.useState<string | null>(
    null
  );
  const [posts, setPosts] = React.useState<CommunityPostRecord[]>([]);
  const [topicFilter, setTopicFilter] = React.useState<"all" | CommunityTopic>(
    "all"
  );

  const [newTopic, setNewTopic] = React.useState<CommunityTopic>("ethics");
  const [newTitle, setNewTitle] = React.useState("");
  const [newBody, setNewBody] = React.useState("");
  const [commentDrafts, setCommentDrafts] = React.useState<
    Record<string, string>
  >({});

  const [reportingPostId, setReportingPostId] = React.useState<string | null>(
    null
  );
  const [reportReason, setReportReason] = React.useState<
    "harassment" | "misinformation" | "self_harm_signal" | "spam" | "other"
  >("misinformation");
  const [reportSummary, setReportSummary] = React.useState("");

  const loadPosts = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/internship/community?topic=${encodeURIComponent(topicFilter)}`
      );
      const json = await res.json();
      if (res.status === 403) {
        setForbiddenMessage(
          json.message ?? "Community access requires an applicant or student role."
        );
        return;
      }
      if (res.ok) {
        setForbiddenMessage(null);
        setPosts(json.posts ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [topicFilter]);

  React.useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/internship/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_post",
        topic: newTopic,
        title: newTitle,
        body: newBody,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setNewTitle("");
      setNewBody("");
      pushToast({ title: t("toastPosted"), tone: "success" });
      await loadPosts();
    } else {
      pushToast({ title: json.message ?? "Could not create post.", tone: "warning" });
    }
  };

  const handleComment = async (postId: string) => {
    const body = (commentDrafts[postId] ?? "").trim();
    if (!body) return;
    const res = await fetch("/api/internship/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_comment", postId, body }),
    });
    if (res.ok) {
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
      await loadPosts();
    }
  };

  const handleReaction = async (
    postId: string,
    reactionType: "helpful" | "insightful"
  ) => {
    const res = await fetch("/api/internship/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_reaction", postId, reactionType }),
    });
    if (res.ok) await loadPosts();
  };

  const handleReport = async (postId: string) => {
    const res = await fetch("/api/internship/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "report_post",
        targetType: "community_post",
        targetId: postId,
        reasonCategory: reportReason,
        summary: reportSummary.trim() || "Reported from student peer community",
      }),
    });
    if (res.ok) {
      setReportingPostId(null);
      setReportSummary("");
      pushToast({ title: t("toastReported"), tone: "success" });
    }
  };

  if (forbiddenMessage) {
    return (
      <Card className="border-amber-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lock className="h-5 w-5 text-amber-700" />
            {t("lockedTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[#253342]">
          {forbiddenMessage}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#253342]">
          {t("subtitle")}
        </p>
      </div>

      <Alert variant="info">
        <AlertTitle>{t("guidelinesTitle")}</AlertTitle>
        <AlertDescription>{t("guidelinesBody")}</AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">{t("newPostTitle")}</CardTitle>
            <CardDescription>{t("newPostDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreatePost} className="space-y-3">
              <div>
                <Label htmlFor="comm-topic" className="text-xs">
                  {t("topicLabel")}
                </Label>
                <select
                  id="comm-topic"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value as CommunityTopic)}
                  className="mt-1 h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-[#090d12]"
                >
                  {TOPICS.filter((tp) => tp.value !== "all").map((tp) => (
                    <option key={tp.value} value={tp.value}>
                      {tp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="comm-title" className="text-xs">
                  {t("postTitleLabel")}
                </Label>
                <Input
                  id="comm-title"
                  required
                  minLength={4}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Active listening study notes"
                />
              </div>
              <div>
                <Label htmlFor="comm-body" className="text-xs">
                  {t("postBodyLabel")}
                </Label>
                <Textarea
                  id="comm-body"
                  required
                  minLength={10}
                  rows={4}
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder={t("postBodyPlaceholder")}
                />
              </div>
              <Button type="submit" size="sm" className="w-full">
                <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                {t("publishButton")}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((tp) => (
              <Button
                key={tp.value}
                size="sm"
                variant={topicFilter === tp.value ? "default" : "outline"}
                onClick={() => setTopicFilter(tp.value)}
              >
                {tp.label}
              </Button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-[#4d5e68]">{t("loading")}</p>
          ) : posts.length === 0 ? (
            <EmptyState
              title={t("emptyTitle")}
              description={t("emptyDesc")}
            />
          ) : (
            posts.map((post) => (
              <Card key={post.id} className="border-stone-200 bg-white">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{post.title}</CardTitle>
                      <CardDescription>
                        {post.authorDisplayName} · {post.topic}
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setReportingPostId(
                          reportingPostId === post.id ? null : post.id
                        )
                      }
                    >
                      <Flag className="mr-1 h-3.5 w-3.5" />
                      {t("reportButton")}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-sm text-[#253342]">{post.body}</p>

                  {reportingPostId === post.id && (
                    <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-xs">
                      <div className="font-semibold text-[#090d12]">
                        {t("reportHeading")}
                      </div>
                      <select
                        value={reportReason}
                        onChange={(e) =>
                          setReportReason(
                            e.target.value as typeof reportReason
                          )
                        }
                        className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2 text-xs"
                      >
                        <option value="misinformation">Misinformation</option>
                        <option value="harassment">Harassment</option>
                        <option value="self_harm_signal">Self-harm signal</option>
                        <option value="spam">Spam</option>
                        <option value="other">Other</option>
                      </select>
                      <Input
                        value={reportSummary}
                        onChange={(e) => setReportSummary(e.target.value)}
                        placeholder="Brief reason for moderator review"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleReport(post.id)}
                      >
                        {t("submitReportButton")}
                      </Button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant={
                        post.viewerReactions.includes("helpful")
                          ? "default"
                          : "outline"
                      }
                      onClick={() => handleReaction(post.id, "helpful")}
                    >
                      <ThumbsUp className="mr-1 h-3.5 w-3.5" />
                      Helpful ({post.reactionCounts.helpful})
                    </Button>
                    <Button
                      size="sm"
                      variant={
                        post.viewerReactions.includes("insightful")
                          ? "default"
                          : "outline"
                      }
                      onClick={() => handleReaction(post.id, "insightful")}
                    >
                      <Lightbulb className="mr-1 h-3.5 w-3.5" />
                      Insightful ({post.reactionCounts.insightful})
                    </Button>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="space-y-2 border-t border-stone-200 pt-3">
                      {post.comments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg bg-[#f8fafc] px-3 py-2 text-xs text-[#253342]"
                        >
                          <span className="font-semibold text-[#090d12]">
                            {c.authorDisplayName}:{" "}
                          </span>
                          {c.body}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Input
                      value={commentDrafts[post.id] ?? ""}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder={t("commentPlaceholder")}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleComment(post.id)}
                    >
                      {t("replyButton")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
