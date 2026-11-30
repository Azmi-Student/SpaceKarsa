import { created, handleRouteError } from "@/lib/api-response";
import { getServerLocale } from "@/lib/i18n/server";
import { guestLoginSchema } from "@/modules/auth/auth.schema";
import { loginAsGuest } from "@/modules/auth/auth.service";

export async function POST(request: Request) {
  try {
    const [rawBody, locale] = await Promise.all([
      request.json().catch(() => ({})) as Promise<unknown>,
      getServerLocale(),
    ]);
    const input = guestLoginSchema.parse(rawBody);
    const result = await loginAsGuest(input, locale);
    return created(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
