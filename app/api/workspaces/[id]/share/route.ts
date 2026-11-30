import { handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { updateShareSettingsSchema } from "@/modules/workspaces/workspaces.schema";
import { updateWorkspaceShareSettings } from "@/modules/workspaces/workspaces.service";

interface ShareRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: ShareRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const rawBody: unknown = await request.json().catch(() => ({}));
    const input = updateShareSettingsSchema.parse(rawBody);
    const workspace = await updateWorkspaceShareSettings(id, user.id, input);
    return ok({ workspace });
  } catch (error) {
    return handleRouteError(error);
  }
}
