import { handleRouteError, ok } from "@/lib/api-response";
import { signRealtimeToken } from "@/lib/realtime-token";
import { requireApiUser } from "@/modules/auth/auth.service";
import { getWorkspaceForUser } from "@/modules/workspaces/workspaces.service";

interface RealtimeTokenRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: RealtimeTokenRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const workspace = await getWorkspaceForUser(id, user.id);

    const token = signRealtimeToken({
      workspaceId: workspace.id,
      userId: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      canEdit: workspace.accessRole !== "viewer",
    });

    return ok({ token });
  } catch (error) {
    return handleRouteError(error);
  }
}
