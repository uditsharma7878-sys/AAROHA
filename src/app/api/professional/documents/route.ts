import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import { requireProfessionalApiAccess } from "@/lib/supabase/professional-auth";
import {
  buildSafeProfessionalDocumentPath,
  getLocalProfessionalStore,
  pushLocalProfessionalNotification,
  syncLocalProfessionalAppToAdminQueue,
  validateProfessionalDocument,
} from "@/modules/professional";

export async function POST(request: Request) {
  const guard = await requireProfessionalApiAccess("professional.apply", request);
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
  const docKindRaw = formData.get("docKind");
  const docKind =
    docKindRaw === "credential" || docKindRaw === "identity" ? docKindRaw : null;

  if (!docKind) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_DOC_KIND",
        message: "docKind must be 'credential' or 'identity'.",
      },
      { status: 400 }
    );
  }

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

  const check = validateProfessionalDocument({
    mimeType: fileEntry.type || "",
    sizeBytes: fileEntry.size ?? bytes.length,
    bytes,
  });

  if (!check.ok || !check.mime || !check.sizeBytes) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_DOCUMENT",
        message: check.error ?? "Invalid verification document.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const safePath = buildSafeProfessionalDocumentPath({
    userId: actor.userId,
    docKind,
    originalFilename: fileEntry.name || `${docKind}-doc`,
    mime: check.mime,
  });

  const applicationIdRaw = formData.get("applicationId");
  const applicationId =
    typeof applicationIdRaw === "string" && applicationIdRaw.trim().length > 0
      ? applicationIdRaw.trim()
      : null;

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalProfessionalStore();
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
          message:
            "Submit your professional application before uploading credential or identity documents.",
        },
        { status: 400 }
      );
    }

    store.documents.set(safePath, {
      path: safePath,
      userId: actor.userId,
      docKind,
      mime: check.mime,
      sizeBytes: check.sizeBytes,
      bytes,
      createdAt: new Date().toISOString(),
    });

    if (docKind === "credential") {
      targetApp.credentialDocumentPath = safePath;
      targetApp.credentialDocumentMime = check.mime;
      targetApp.credentialDocumentSizeBytes = check.sizeBytes;
    } else {
      targetApp.identityDocumentPath = safePath;
      targetApp.identityDocumentMime = check.mime;
      targetApp.identityDocumentSizeBytes = check.sizeBytes;
    }

    if (
      targetApp.status === "submitted" &&
      targetApp.credentialDocumentPath &&
      targetApp.identityDocumentPath
    ) {
      targetApp.status = "pending_verification";
      const profile = store.profiles.find((p) => p.userId === actor.userId);
      if (profile && profile.verificationStatus === "submitted") {
        profile.verificationStatus = "pending_verification";
      }
      pushLocalProfessionalNotification({
        userId: actor.userId,
        applicationId: targetApp.id,
        title: "Documents received · pending_verification",
        body: "Both credential and identity documents are uploaded. Your application is queued for admin credential review.",
      });
    }

    targetApp.updatedAt = new Date().toISOString();
    syncLocalProfessionalAppToAdminQueue(targetApp);

    return NextResponse.json(
      {
        ok: true,
        mode: "local_preview",
        docKind,
        documentPath: safePath,
        status: targetApp.status,
      },
      { status: 201 }
    );
  }

  const { data: appRow } = await actor.supabase
    .from("professional_applications")
    .select(
      "id, status, credential_document_path, identity_document_path"
    )
    .eq("user_id", actor.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!appRow) {
    return NextResponse.json(
      {
        ok: false,
        code: "APPLICATION_REQUIRED",
        message: "Submit your professional application before uploading documents.",
      },
      { status: 400 }
    );
  }

  const targetAppId = applicationId ?? appRow.id;

  const { error: uploadError } = await actor.supabase.storage
    .from("professional-documents")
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

  const hasCredential =
    docKind === "credential" || Boolean(appRow.credential_document_path);
  const hasIdentity =
    docKind === "identity" || Boolean(appRow.identity_document_path);
  const nextStatus =
    appRow.status === "submitted" && hasCredential && hasIdentity
      ? "pending_verification"
      : appRow.status;

  const updateFields =
    docKind === "credential"
      ? {
          credential_document_path: safePath,
          credential_document_mime: check.mime,
          credential_document_size_bytes: check.sizeBytes,
          status: nextStatus,
        }
      : {
          identity_document_path: safePath,
          identity_document_mime: check.mime,
          identity_document_size_bytes: check.sizeBytes,
          status: nextStatus,
        };

  const { error: updateErr } = await actor.supabase
    .from("professional_applications")
    .update(updateFields)
    .eq("id", targetAppId)
    .eq("user_id", actor.userId);

  if (updateErr) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: updateErr.message },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "supabase",
      docKind,
      documentPath: safePath,
      status: nextStatus,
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
  const proGuard = await requireProfessionalApiAccess("professional.apply", request);
  let authorized = false;
  let mode: "supabase" | "local_preview" = "local_preview";
  let supabaseClient: Awaited<
    ReturnType<typeof import("@/lib/supabase/server").createServerSupabaseClient>
  > = null;

  if (proGuard.ok && proGuard.actor.userId === ownerFolder) {
    authorized = true;
    mode = proGuard.actor.mode;
    supabaseClient = proGuard.actor.supabase ?? null;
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
        message:
          "Professional verification documents are private to the owner and authorized reviewers.",
      },
      { status: 403 }
    );
  }

  if (mode === "local_preview" || !supabaseClient) {
    const doc = getLocalProfessionalStore().documents.get(docPath);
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
      docKind: doc.docKind,
      mime: doc.mime,
      sizeBytes: doc.sizeBytes,
      signedUrl: `/api/professional/documents?path=${encodeURIComponent(doc.path)}&download=1`,
    });
  }

  const { data, error } = await supabaseClient.storage
    .from("professional-documents")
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
