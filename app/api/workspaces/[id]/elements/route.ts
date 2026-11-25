import { created, handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { createCanvasElementSchema } from "@/modules/canvas/canvas.schema";
import {
  createWorkspaceCanvasElement,
  listWorkspaceCanvasElements,
} from "@/modules/canvas/canvas.service";

interface CanvasElementsRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: CanvasElementsRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const elements = await listWorkspaceCanvasElements(id, user.id);
    return ok({ elements });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(
  request: Request,
  context: CanvasElementsRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const rawBody: unknown = await request.json();
    const input = createCanvasElementSchema.parse(rawBody);
    const element = await createWorkspaceCanvasElement(id, user.id, input);
    return created({ element });
  } catch (error) {
    return handleRouteError(error);
  }
}
