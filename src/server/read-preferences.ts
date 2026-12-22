import "server-only";
import { cookies, headers } from "next/headers";
import type { Language } from "../lib/language";
import { chooseLanguage, chooseTheme, type Theme } from "../lib/preferences";

export async function readPreferences(): Promise<{ language: Language; theme: Theme | undefined }> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  return {
    language: chooseLanguage(jar.get("language")?.value, requestHeaders.get("accept-language")),
    theme: chooseTheme(jar.get("theme")?.value),
  };
}
