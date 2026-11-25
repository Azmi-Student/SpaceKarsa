import { created, handleRouteError } from "@/lib/api-response";
import { guestLoginSchema } from "@/modules/auth/auth.schema";
import { loginAsGuest } from "@/modules/auth/auth.service";

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json().catch(() => ({}));
    const input = guestLoginSchema.parse(rawBody);
    const result = await loginAsGuest(input);
    return created(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
