import { handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { updateTaskCardSchema } from "@/modules/tasks/tasks.schema";
import {
  deleteWorkspaceTaskCard,
  updateWorkspaceTaskCard,
} from "@/modules/tasks/tasks.service";

interface TaskRouteContext {
  params: Promise<{ id: string; taskId: string }>;
}

export async function PATCH(request: Request, context: TaskRouteContext) {
  try {
    const user = await requireApiUser();
    const { id, taskId } = await context.params;
    const rawBody: unknown = await request.json();
    const input = updateTaskCardSchema.parse(rawBody);
    const taskCard = await updateWorkspaceTaskCard(id, taskId, user.id, input);
    return ok({ taskCard });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, context: TaskRouteContext) {
  try {
    const user = await requireApiUser();
    const { id, taskId } = await context.params;
    const deleted = await deleteWorkspaceTaskCard(id, taskId, user.id);
    return ok({ deleted: true, id: deleted.id });
  } catch (error) {
    return handleRouteError(error);
  }
}
