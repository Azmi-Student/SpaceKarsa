import { created, handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { createTaskCardSchema } from "@/modules/tasks/tasks.schema";
import {
  createWorkspaceTaskCard,
  listWorkspaceTaskCards,
} from "@/modules/tasks/tasks.service";

interface TasksRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: TasksRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const taskCards = await listWorkspaceTaskCards(id, user.id);
    return ok({ taskCards });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: TasksRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const rawBody: unknown = await request.json();
    const input = createTaskCardSchema.parse(rawBody);
    const taskCard = await createWorkspaceTaskCard(id, user.id, input);
    return created({ taskCard });
  } catch (error) {
    return handleRouteError(error);
  }
}
