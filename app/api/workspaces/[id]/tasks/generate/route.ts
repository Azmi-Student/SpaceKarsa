import { created, handleRouteError } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { generateTaskCardSchema } from "@/modules/tasks/tasks.schema";
import { generateWorkspaceTaskCard } from "@/modules/tasks/tasks.service";

interface GenerateTaskRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  request: Request,
  context: GenerateTaskRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const rawBody: unknown = await request.json();
    const input = generateTaskCardSchema.parse(rawBody);
    const taskCard = await generateWorkspaceTaskCard(id, user.id, input);
    return created({ taskCard });
  } catch (error) {
    return handleRouteError(error);
  }
}
