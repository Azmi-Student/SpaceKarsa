import { handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { renameWorkspaceSchema } from "@/modules/workspaces/workspaces.schema";
import {
  deleteWorkspace,
  getWorkspaceForUser,
  listWorkspaceMembersForUser,
  renameWorkspace,
} from "@/modules/workspaces/workspaces.service";

interface WorkspaceRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: WorkspaceRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const [workspace, members] = await Promise.all([
      getWorkspaceForUser(id, user.id),
      listWorkspaceMembersForUser(id, user.id),
    ]);
    return ok({ workspace, members });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, context: WorkspaceRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const rawBody: unknown = await request.json();
    const input = renameWorkspaceSchema.parse(rawBody);
    const workspace = await renameWorkspace(id, user.id, input);
    return ok({ workspace });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, context: WorkspaceRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const deleted = await deleteWorkspace(id, user.id);
    return ok({ deleted: true, id: deleted.id });
  } catch (error) {
    return handleRouteError(error);
  }
}
