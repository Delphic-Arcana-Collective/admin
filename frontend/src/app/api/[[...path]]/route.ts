import { handleApi } from "@/lib/api-handler";

type Ctx = { params: Promise<{ path?: string[] }> };

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function dispatch(request: Request, ctx: Ctx): Promise<Response> {
  const params = await ctx.params;
  return withCors(await handleApi({ request, params: { path: params.path } }));
}

export async function OPTIONS() {
  return withCors(new Response(null, { status: 204 }));
}

export async function GET(request: Request, ctx: Ctx) {
  return dispatch(request, ctx);
}

export async function POST(request: Request, ctx: Ctx) {
  return dispatch(request, ctx);
}

export async function PUT(request: Request, ctx: Ctx) {
  return dispatch(request, ctx);
}

export async function DELETE(request: Request, ctx: Ctx) {
  return dispatch(request, ctx);
}
