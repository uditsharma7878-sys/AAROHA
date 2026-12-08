import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import { requireInternshipApiAccess } from "@/lib/supabase/internship-auth";
import {
  buildSafeInternshipDocumentPath,
  getLocalInternshipStore,
  validateInternshipDocument,
} from "@/modules/internship";

export async function POST(request: Request) {
  const guard = await requireInternshipApiAccess("internship.apply", request);
  if (!guard.ok) return guard.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_FORM", message: "Multipart form data required." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  const applicationIdRaw = formData.get("applicationId");
  const applicationId =
    typeof applicationIdRaw === "string" && applicationIdRaw.trim().length > 0
      ? applicationIdRaw.trim()
      : null;

  if (
    !fileEntry ||
    typeof fileEntry === "string" ||
    typeof fileEntry.arrayBuffer !== "function"
  ) {
    return NextResponse.json(
      { ok: false, code: "MISSING_FILE", message: "Please attach a PDF, PNG, or JPEG file." },
      { status: 400 }
    );
  }

  const arrayBuffer = await fileEntry.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const check = validateInternshipDocument({
    mimeType: fileEntry.type || "",
    sizeBytes: fileEntry.size ?? bytes.length,
    bytes,
  });

  if (!check.ok || !check.mime || !check.sizeBytes) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_DOCUMENT",
        message: check.error ?? "Invalid document upload.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const safePath = buildSafeInternshipDocumentPath({
    userId: actor.userId,
    originalFilename: fileEntry.name || "document",
    mime: check.mime,
  });

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const targetApp = applicationId
      ? store.applications.find(
          (a) => a.id === applicationId && a.userId === actor.userId
        )
      : store.applications.find((a) => a.userId === actor.userId);

    if (!targetApp) {
      return NextResponse.json(
        {
          ok: false,
          code: "APPLICATION_REQUIRED",
          message: "Submit your internship application before uploading verification documents.",
        },
        { status: 400 }
      );
    }

    store.documents.set(safePath, {
      path: safePath,
      userId: actor.userId,
      mime: check.mime,
      sizeBytes: check.sizeBytes,
      bytes,
      createdAt: new Date().toISOString(),
    });

    targetApp.documentPath = safePath;
    targetApp.documentMime = check.mime;
    targetApp.documentSizeBytes = check.sizeBytes;
    targetApp.updatedAt = new Date().toISOString();

    return NextResponse.json(
      {
        ok: true,
        mode: "local_preview",
        documentPath: safePath,
        documentMime: check.mime,
        documentSizeBytes: check.sizeBytes,
      },
      { status: 201 }
    );
  }

  // Verify user owns an application first
  const { data: appRow } = await actor.supabase
    .from("internship_applications")
    .select("id")
    .eq("user_id", actor.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!appRow) {
    return NextResponse.json(
      {
        ok: false,
        code: "APPLICATION_REQUIRED",
        message: "Submit your internship application before uploading documents.",
      },
      { status: 400 }
    );
  }

  const targetAppId = applicationId ?? appRow.id;

  const { error: uploadError } = await actor.supabase.storage
    .from("internship-documents")
    .upload(safePath, bytes, {
      contentType: check.mime,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { ok: false, code: "STORAGE_ERROR", message: uploadError.message },
      { status: 500 }
    );
  }

  const { error: updateError } = await actor.supabase
    .from("internship_applications")
    .update({
      document_path: safePath,
      document_mime: check.mime,
      document_size_bytes: check.sizeBytes,
    })
    .eq("id", targetAppId)
    .eq("user_id", actor.userId);

  if (updateError) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: updateError.message },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "supabase",
      documentPath: safePath,
      documentMime: check.mime,
      documentSizeBytes: check.sizeBytes,
    },
    { status: 201 }
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const docPath = url.searchParams.get("path")?.trim() ?? "";
  if (!docPath || docPath.includes("..") || !docPath.includes("/")) {
    return NextResponse.json(
      { ok: false, code: "INVALID_PATH", message: "Valid document path required." },
      { status: 400 }
    );
  }

  const ownerFolder = docPath.split("/")[0] ?? "";

  // Allow either the owning applicant or an authorized reviewer (`admin.reviews.decide`)
  const internGuard = await requireInternshipApiAccess("internship.apply", request);
  let authorized = false;
  let mode: "supabase" | "local_preview" = "local_preview";
  let supabaseClient: Awaited<
    ReturnType<typeof import("@/lib/supabase/server").createServerSupabaseClient>
  > = null;

  if (internGuard.ok && internGuard.actor.userId === ownerFolder) {
    authorized = true;
    mode = internGuard.actor.mode;
    supabaseClient = internGuard.actor.supabase ?? null;
  } else {
    const adminGuard = await requireAdminApiAccess("admin.reviews.decide", request);
    if (adminGuard.ok) {
      authorized = true;
      mode = adminGuard.actor.mode;
      supabaseClient = adminGuard.actor.supabase ?? null;
    }
  }

  if (!authorized) {
    return NextResponse.json(
      {
        ok: false,
        code: "FORBIDDEN",
        message: "Documents are private to the owning applicant and authorized reviewers.",
      },
      { status: 403 }
    );
  }

  if (mode === "local_preview" || !supabaseClient) {
    const doc = getLocalInternshipStore().documents.get(docPath);
    if (!doc) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Document not found." },
        { status: 404 }
      );
    }

    if (url.searchParams.get("download") === "1") {
      return new NextResponse(Buffer.from(doc.bytes), {
        status: 200,
        headers: {
          "Content-Type": doc.mime,
          "Content-Disposition": "attachment",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      documentPath: doc.path,
      mime: doc.mime,
      sizeBytes: doc.sizeBytes,
      signedUrl: `/api/internship/documents?path=${encodeURIComponent(doc.path)}&download=1`,
    });
  }

  const { data, error } = await supabaseClient.storage
    .from("internship-documents")
    .createSignedUrl(docPath, 120);

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      {
        ok: false,
        code: "NOT_FOUND",
        message: error?.message ?? "Unable to generate signed document URL.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    documentPath: docPath,
    signedUrl: data.signedUrl,
    expiresInSeconds: 120,
  });
}
