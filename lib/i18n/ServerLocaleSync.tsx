import { ClientLocaleSync } from "./ClientLocaleSync";
import { getServerLocale } from "./server";

export async function ServerLocaleSync() {
  const locale = await getServerLocale();
  return <ClientLocaleSync serverLocale={locale} />;
}
