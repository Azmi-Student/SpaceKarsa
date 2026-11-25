import { handleRouteError, ok } from "@/lib/api-response";
import { loginSchema } from "@/modules/auth/auth.schema";
import { loginWithEmail } from "@/modules/auth/auth.service";

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const input = loginSchema.parse(rawBody);
    const result = await loginWithEmail(input);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
