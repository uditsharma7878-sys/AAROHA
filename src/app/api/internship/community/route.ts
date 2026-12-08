import { NextResponse } from "next/server";
import { requireInternshipApiAccess } from "@/lib/supabase/internship-auth";
import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import {
  communityActionSchema,
  getLocalInternshipStore,
  type CommunityCommentRecord,
  type CommunityPostRecord,
} from "@/modules/internship";

export async function GET(request: Request) {
  const guard = await requireInternshipApiAccess("internship.access", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const topicFilter = new URL(request.url).searchParams.get("topic")?.trim();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const posts = getLocalInternshipStore()
      .communityPosts.filter((p) => !p.isHidden)
      .filter((p) => (!topicFilter || topicFilter === "all" ? true : p.topic === topicFilter));

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      posts,
    });
  }

  let postQuery = actor.supabase
    .from("internship_community_posts")
    .select(
      "id, author_user_id, author_display_name, topic, title, body, is_hidden, created_at"
    )
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(50);

  if (topicFilter && topicFilter !== "all") {
    postQuery = postQuery.eq("topic", topicFilter);
  }

  const { data: postRows, error: postError } = await postQuery;
  if (postError) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: postError.message },
      { status: 500 }
    );
  }

  const postIds = (postRows ?? []).map((p) => p.id);
  const [{ data: commentRows }, { data: reactionRows }] =
    postIds.length > 0
      ? await Promise.all([
          actor.supabase
            .from("internship_community_comments")
            .select(
              "id, post_id, author_user_id, author_display_name, body, is_hidden, created_at"
            )
            .in("post_id", postIds)
            .eq("is_hidden", false)
            .order("created_at", { ascending: true }),
          actor.supabase
            .from("internship_community_reactions")
            .select("id, post_id, user_id, reaction_type")
            .in("post_id", postIds),
        ])
      : [{ data: [] }, { data: [] }];

  const commentsByPost = new Map<string, CommunityCommentRecord[]>();
  for (const c of commentRows ?? []) {
    const arr = commentsByPost.get(c.post_id) ?? [];
    arr.push({
      id: c.id,
      postId: c.post_id,
      authorUserId: c.author_user_id,
      authorDisplayName: c.author_display_name,
      body: c.body,
      isHidden: c.is_hidden,
      createdAt: c.created_at,
    });
    commentsByPost.set(c.post_id, arr);
  }

  const posts: CommunityPostRecord[] = (postRows ?? []).map((p) => {
    const postReactions = (reactionRows ?? []).filter((r) => r.post_id === p.id);
    return {
      id: p.id,
      authorUserId: p.author_user_id,
      authorDisplayName: p.author_display_name,
      topic: p.topic,
      title: p.title,
      body: p.body,
      isHidden: p.is_hidden,
      createdAt: p.created_at,
      comments: commentsByPost.get(p.id) ?? [],
      reactionCounts: {
        helpful: postReactions.filter((r) => r.reaction_type === "helpful").length,
        insightful: postReactions.filter((r) => r.reaction_type === "insightful")
          .length,
      },
      viewerReactions: postReactions
        .filter((r) => r.user_id === actor.userId)
        .map((r) => r.reaction_type as "helpful" | "insightful"),
    };
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    posts,
  });
}

export async function POST(request: Request) {
  const guard = await requireInternshipApiAccess("internship.access", request);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = communityActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Invalid community request." },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  const actionData = parsed.data;
  if (actionData.action === "create_post") {
    if (actor.mode === "local_preview" || !actor.supabase) {
      const post: CommunityPostRecord = {
        id: crypto.randomUUID(),
        authorUserId: actor.userId,
        authorDisplayName: actor.displayName,
        topic: actionData.topic,
        title: actionData.title,
        body: actionData.body,
        isHidden: false,
        createdAt: now,
        comments: [],
        reactionCounts: { helpful: 0, insightful: 0 },
        viewerReactions: [],
      };
      getLocalInternshipStore().communityPosts.unshift(post);
      return NextResponse.json({ ok: true, post }, { status: 201 });
    }

      const { data, error } = await actor.supabase
      .from("internship_community_posts")
      .insert({
        author_user_id: actor.userId,
        author_display_name: actor.displayName,
        topic: actionData.topic,
        title: actionData.title,
        body: actionData.body,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, code: "DB_ERROR", message: error?.message ?? "Failed to post." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, post: data }, { status: 201 });
  }

  if (actionData.action === "create_comment") {
    if (actor.mode === "local_preview" || !actor.supabase) {
      const post = getLocalInternshipStore().communityPosts.find(
        (p) => p.id === actionData.postId
      );
      if (!post) {
        return NextResponse.json(
          { ok: false, code: "NOT_FOUND", message: "Post not found." },
          { status: 404 }
        );
      }
      const comment: CommunityCommentRecord = {
        id: crypto.randomUUID(),
        postId: post.id,
        authorUserId: actor.userId,
        authorDisplayName: actor.displayName,
        body: actionData.body,
        isHidden: false,
        createdAt: now,
      };
      post.comments.push(comment);
      return NextResponse.json({ ok: true, comment }, { status: 201 });
    }

    const { data, error } = await actor.supabase
      .from("internship_community_comments")
      .insert({
        post_id: actionData.postId,
        author_user_id: actor.userId,
        author_display_name: actor.displayName,
        body: actionData.body,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, code: "DB_ERROR", message: error?.message ?? "Failed to comment." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, comment: data }, { status: 201 });
  }

  if (actionData.action === "toggle_reaction") {
    const rType = actionData.reactionType;
    if (actor.mode === "local_preview" || !actor.supabase) {
      const post = getLocalInternshipStore().communityPosts.find(
        (p) => p.id === actionData.postId
      );
      if (!post) {
        return NextResponse.json(
          { ok: false, code: "NOT_FOUND", message: "Post not found." },
          { status: 404 }
        );
      }
      const already = post.viewerReactions.includes(rType);
      if (already) {
        post.viewerReactions = post.viewerReactions.filter((r) => r !== rType);
        post.reactionCounts[rType] = Math.max(0, post.reactionCounts[rType] - 1);
      } else {
        post.viewerReactions.push(rType);
        post.reactionCounts[rType] += 1;
      }
      return NextResponse.json({ ok: true, active: !already });
    }

    const { data: existing } = await actor.supabase
      .from("internship_community_reactions")
      .select("id")
      .eq("post_id", actionData.postId)
      .eq("user_id", actor.userId)
      .eq("reaction_type", rType)
      .maybeSingle();

    if (existing) {
      await actor.supabase
        .from("internship_community_reactions")
        .delete()
        .eq("id", existing.id);
      return NextResponse.json({ ok: true, active: false });
    }

    const { error } = await actor.supabase
      .from("internship_community_reactions")
      .insert({
        post_id: actionData.postId,
        user_id: actor.userId,
        reaction_type: rType,
      });

    if (error) {
      return NextResponse.json(
        { ok: false, code: "DB_ERROR", message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, active: true });
  }

  // report_post -> routes to Admin Moderation Queue
  if (actor.mode === "local_preview" || !actor.supabase) {
    const modItem = {
      id: crypto.randomUUID(),
      targetType: actionData.targetType,
      targetId: actionData.targetId,
      reasonCategory: actionData.reasonCategory,
      summary: actionData.summary,
      status: "open" as const,
      resolutionNote: "",
      createdAt: now,
      resolvedAt: null,
    };
    getLocalAdminStore().moderationQueue.unshift(modItem);
    return NextResponse.json({ ok: true, report: modItem }, { status: 201 });
  }

  const { data, error } = await actor.supabase
    .from("moderation_queue")
    .insert({
      reporter_user_id: actor.userId,
      target_type: actionData.targetType,
      target_id: actionData.targetId,
      reason_category: actionData.reasonCategory,
      summary: actionData.summary,
      status: "open",
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error?.message ?? "Report failed." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, report: data }, { status: 201 });
}
