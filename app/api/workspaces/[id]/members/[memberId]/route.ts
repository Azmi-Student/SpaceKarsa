import { handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { updateMemberRoleSchema } from "@/modules/workspaces/workspaces.schema";
import {
  removeWorkspaceMember,
  updateWorkspaceMemberRole,
} from "@/modules/workspaces/workspaces.service";

interface MemberItemRouteContext {
  params: Promise<{ id: string; memberId: string }>;
}

export async function PATCH(
  request: Request,
  context: MemberItemRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id, memberId } = await context.params;
    const rawBody: unknown = await request.json().catch(() => ({}));
    const input = updateMemberRoleSchema.parse(rawBody);
    const result = await updateWorkspaceMemberRole(
      id,
      user.id,
      memberId,
      input,
    );
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: MemberItemRouteContext,
) {
  try {
    const user = await requireApiUser();
    const { id, memberId } = await context.params;
    const result = await removeWorkspaceMember(id, user.id, memberId);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
