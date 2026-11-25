import { handleRouteError, ok } from "@/lib/api-response";
import { getCurrentUser } from "@/modules/auth/auth.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return ok({ user });
  } catch (error) {
    return handleRouteError(error);
  }
}
