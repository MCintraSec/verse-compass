import { handleQuestion } from "../../../server/handle-question";
import { getService, limiter } from "../../../server/service";

export async function POST(request: Request): Promise<Response> {
  return handleQuestion(request, {
    limiter,
    findAnswer: async (question) => (await getService())(question),
  });
}
