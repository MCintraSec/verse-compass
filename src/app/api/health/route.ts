import { getService } from "../../../server/service";

export const dynamic = "force-dynamic";

/** Docker calls this. The first call also loads the model, so no visitor has to wait for it. */
export async function GET(): Promise<Response> {
  try {
    await getService();
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
