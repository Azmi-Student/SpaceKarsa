import { handleRouteError, ok } from "@/lib/api-response";
import { logoutCurrentUser } from "@/modules/auth/auth.service";

export async function POST() {
  try {
    await logoutCurrentUser();
    return ok({ loggedOut: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
