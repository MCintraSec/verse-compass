import { Site } from "../components/site";
import { readPreferences } from "../server/read-preferences";

export default async function Home() {
  const { language } = await readPreferences();
  return <Site initialLanguage={language} />;
}
