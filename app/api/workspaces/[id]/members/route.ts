import { created, handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { inviteMemberSchema } from "@/modules/workspaces/workspaces.schema";
import {
  inviteWorkspaceMemberByEmail,
  listWorkspaceMembersForUser,
} from "@/modules/workspaces/workspaces.service";

interface MembersRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: MembersRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const members = await listWorkspaceMembersForUser(id, user.id);
    return ok({ members });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: MembersRouteContext) {
  try {
    const user = await requireApiUser();
    const { id } = await context.params;
    const rawBody: unknown = await request.json().catch(() => ({}));
    const input = inviteMemberSchema.parse(rawBody);
    const result = await inviteWorkspaceMemberByEmail(id, user.id, input);
    return created(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
