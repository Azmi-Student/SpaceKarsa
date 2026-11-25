import { created, handleRouteError } from "@/lib/api-response";
import { registerSchema } from "@/modules/auth/auth.schema";
import { registerWithEmail } from "@/modules/auth/auth.service";

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const input = registerSchema.parse(rawBody);
    const result = await registerWithEmail(input);
    return created(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
