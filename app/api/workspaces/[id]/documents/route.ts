import { created, handleRouteError } from "@/lib/api-response";
import { ValidationError } from "@/lib/errors";
import { requireApiUser } from "@/modules/auth/auth.service";
import { uploadDocumentFieldsSchema } from "@/modules/documents/documents.schema";
import { uploadWorkspaceDocument } from "@/modules/documents/documents.service";

interface DocumentsRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: DocumentsRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;

    const formData = await request.formData().catch(() => {
      throw new ValidationError("Permintaan upload tidak valid.");
    });

    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new ValidationError("File dokumen wajib dilampirkan.");
    }

    const fields = uploadDocumentFieldsSchema.parse({
      docType: formData.get("docType"),
    });

    const document = await uploadWorkspaceDocument(id, user.id, file, fields);
    return created({ document });
  } catch (error) {
    return handleRouteError(error);
  }
}
