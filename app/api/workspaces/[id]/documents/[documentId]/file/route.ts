import { handleRouteError } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { getWorkspaceDocumentFile } from "@/modules/documents/documents.service";

interface DocumentFileRouteContext {
  params: Promise<{ id: string; documentId: string }>;
}

export async function GET(
  _request: Request,
  context: DocumentFileRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id, documentId } = await context.params;
    const file = await getWorkspaceDocumentFile(id, documentId, user.id);

    const contentType =
      file.kind === "pdf" ? "application/pdf" : "text/plain; charset=utf-8";

    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
