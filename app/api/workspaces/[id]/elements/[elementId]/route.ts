import { handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { updateCanvasElementSchema } from "@/modules/canvas/canvas.schema";
import {
  deleteWorkspaceCanvasElement,
  updateWorkspaceCanvasElement,
} from "@/modules/canvas/canvas.service";

interface CanvasElementRouteContext {
  params: Promise<{ id: string; elementId: string }>;
}

export async function PATCH(
  request: Request,
  context: CanvasElementRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id, elementId } = await context.params;
    const rawBody: unknown = await request.json();
    const input = updateCanvasElementSchema.parse(rawBody);
    const element = await updateWorkspaceCanvasElement(
      id,
      elementId,
      user.id,
      input,
    );
    return ok({ element });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: CanvasElementRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id, elementId } = await context.params;
    const deleted = await deleteWorkspaceCanvasElement(id, elementId, user.id);
    return ok({ deleted: true, id: deleted.id });
  } catch (error) {
    return handleRouteError(error);
  }
}
