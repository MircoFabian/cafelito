// Supabase Edge Function: leer-bolsa
// Recibe una foto (data URL) y devuelve los datos del café en JSON.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const COUNTRIES = ["Bolivia","Brasil","Burundi","Camerún","China","Colombia","Costa de Marfil","Costa Rica","Cuba","Ecuador","El Salvador","Estados Unidos (Hawái)","Etiopía","Filipinas","Guatemala","Haití","Honduras","India","Indonesia","Jamaica","Kenia","Laos","Madagascar","Malaui","México","Myanmar","Nepal","Nicaragua","Panamá","Papúa Nueva Guinea","Perú","RD Congo","República Dominicana","Ruanda","Taiwán","Tailandia","Tanzania","Timor Oriental","Uganda","Venezuela","Vietnam","Yemen","Zambia","Zimbabue"];
const FLAVORS = ["Chocolate","Caramelo","Nuez","Miel","Frutos rojos","Cítrico","Tropical","Fruta de hueso","Floral","Té","Especias","Vinoso"];
const PROMPT = `Esta es la foto de una bolsa de café de especialidad. Extrae lo que se vea escrito y responde SOLO con un JSON con estas claves, en español:
{"name":"nombre del café o lote","roaster":"tostador o marca","country":"UN país exacto de esta lista: ${COUNTRIES.join(", ")}","origin":"solo el nombre de la región o departamento (ej. Cusco, Cajamarca, Huila), sin finca","process":"proceso (lavado, natural, honey...)","flavors":["hasta 5 etiquetas de esta lista: ${FLAVORS.join(", ")}"],"notes":"otras notas de cata o variedad"}
En flavors pon solo etiquetas de esa lista que correspondan a las notas de cata escritas en la bolsa. Si un dato no se ve o no está en la lista, deja "" o []. No inventes nada. No escribas nada fuera del JSON.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { image } = await req.json();
    const m = String(image).match(/^data:(image\/\w+);base64,(.+)$/);
    if (!m) throw new Error("Imagen no válida");
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 500,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: m[1], data: m[2] } },
          { type: "text", text: PROMPT },
        ]}],
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error("Anthropic " + r.status + ": " + (j.error?.message ?? "error"));
    const text = j.content?.[0]?.text ?? "{}";
    const json = text.match(/\{[\s\S]*\}/)?.[0] ?? "{}";
    return new Response(json, { headers: { ...cors, "content-type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...cors, "content-type": "application/json" } });
  }
});
