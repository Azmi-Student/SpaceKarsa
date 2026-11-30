import { created, handleRouteError } from "@/lib/api-response";
import { getServerLocale } from "@/lib/i18n/server";
import { runCanvasAgentInputSchema } from "@/modules/ai/ai.schema";
import { runWorkspaceCanvasAgent } from "@/modules/ai/ai.service";
import { requireApiUser } from "@/modules/auth/auth.service";

interface CanvasAgentRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  request: Request,
  context: CanvasAgentRouteContext,
) {
  try {
    const user = await requireApiUser();
    const locale = await getServerLocale();
    const { id } = await context.params;
    const rawBody: unknown = await request.json();
    const input = runCanvasAgentInputSchema.parse(rawBody);
    const result = await runWorkspaceCanvasAgent(id, user.id, input, locale);
    return created(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
