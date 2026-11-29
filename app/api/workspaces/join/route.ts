import { handleRouteError, ok } from "@/lib/api-response";
import { requireApiUser } from "@/modules/auth/auth.service";
import { joinWorkspaceSchema } from "@/modules/workspaces/workspaces.schema";
import { joinWorkspaceByLinkOrToken } from "@/modules/workspaces/workspaces.service";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const rawBody: unknown = await request.json().catch(() => ({}));
    const input = joinWorkspaceSchema.parse(rawBody);
    const result = await joinWorkspaceByLinkOrToken(input.linkOrToken, user.id);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
