export const config = { runtime: "edge" };

export default async function handler(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const target = searchParams.get("url")?.trim() ?? "";

  if (!target || !/^https?:\/\/(www\.)?(ogol\.com\.br|zerozero\.pt|ceroacero\.es)\//i.test(target)) {
    return new Response(JSON.stringify({ ok: false, error: "Informe uma URL válida do Ogol (ogol.com.br)." }), {
      status: 400,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }

  try {
    const res = await fetch(target, {
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        "accept": "text/html,application/xhtml+xml",
        "accept-language": "pt-BR,pt;q=0.9",
      },
    });
    const html = await res.text();
    return new Response(JSON.stringify({ ok: res.ok, status: res.status, url: target, html }), {
      status: res.ok ? 200 : res.status,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
}
