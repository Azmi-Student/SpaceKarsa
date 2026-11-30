import { created, handleRouteError, ok } from "@/lib/api-response";
import { getServerLocale } from "@/lib/i18n/server";
import { requireApiUser } from "@/modules/auth/auth.service";
import { createWorkspaceSchema } from "@/modules/workspaces/workspaces.schema";
import {
  createWorkspace,
  listUserWorkspaces,
} from "@/modules/workspaces/workspaces.service";

export async function GET() {
  try {
    const user = await requireApiUser();
    const workspaces = await listUserWorkspaces(user.id);
    return ok({ workspaces });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const [user, locale] = await Promise.all([
      requireApiUser(),
      getServerLocale(),
    ]);
    const rawBody: unknown = await request.json().catch(() => ({}));
    const input = createWorkspaceSchema.parse(rawBody);
    const workspace = await createWorkspace(user.id, input, locale);
    return created({ workspace });
  } catch (error) {
    return handleRouteError(error);
  }
}
