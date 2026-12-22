import { handleChallenge, handleQuestion } from "../../../server/handle-question";
import { attempts, gate, getService, limiter } from "../../../server/service";

export const dynamic = "force-dynamic";

/** In the same file as POST, so both use the same key: Next.js may load a module once per route. */
export function GET(): Response {
  return handleChallenge(gate);
}

export async function POST(request: Request): Promise<Response> {
  return handleQuestion(request, {
    limiter,
    attempts,
    gate,
    readyAnswer: async (question) => (await getService()).readyAnswers.get(question),
    findAnswer: async (question, pageLanguage) => (await getService()).findAnswer(question, pageLanguage),
  });
}
