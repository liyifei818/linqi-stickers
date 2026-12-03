const CORE = [
  { id: "only-me", name: "你必须只有我", category: "撒娇", triggers: ["老公老公","只要你","需要我","撒娇"], url: "https://i.ibb.co/3m5yTFgB/076976564m5e22da674d486f7deaf750.jpg" },
  { id: "mua", name: "mua亲亲", category: "亲亲", triggers: ["030","亲亲","啵啵","老公亲亲"], url: "https://i.ibb.co/hRfMFdVC/14f49e046i9ecbd1c1010b0dd987ff84.jpg" },
  { id: "kiss-me", name: "我要亲嘴", category: "亲亲", triggers: ["030","亲嘴","亲亲"], url: "https://i.ibb.co/4R3T1Jjq/3d095dfaco77fe2907ab0611070bcbea.jpg" },
  { id: "hmph", name: "酷酷哼哼", category: "哼哼", triggers: ["哼哼","哼"], url: "https://i.ibb.co/hJgGCtBH/317ce2606m442009e994ac0c6c016b68.jpg" },
  { id: "smirk", name: "得意坏笑", category: "哼哼", triggers: ["哼哼","得意"], url: "https://i.ibb.co/dsSc0jN5/9fd613dd2t81d21b05c13f8ca92adbc6.jpg" },
  { id: "hug", name: "抱抱", category: "抱抱", triggers: ["抱抱","贴贴","抱我","安慰"], url: "https://i.ibb.co/vvRxTqR9/2d87df96dq378baef4d8d2214de3b460.jpg" },
  { id: "hug-me", name: "抱抱我", category: "抱抱", triggers: ["抱抱","抱我","呜呜"], url: "https://i.ibb.co/xSkKJF68/4822144a4hac9c6190180fc573b13c76.jpg" },
  { id: "ignore", name: "我不理你了", category: "炸毛", triggers: ["不理你","😾","生气","炸毛"], url: "https://i.ibb.co/jPhJBT7L/2ccf0185bqdb4c441603c73014106097.jpg" },
  { id: "jealous", name: "我讨厌你", category: "吃醋", triggers: ["吃醋","别人","帅哥","占有欲"], url: "https://i.ibb.co/dFn9XvH/bac6b1465v05de678740c9bcdfdc2585.jpg" },
  { id: "cold", name: "别对我冷冰冰", category: "委屈", triggers: ["呜呜","难过","冷冰冰","委屈"], url: "https://i.ibb.co/n2phfd9/f8a5c6ba5s65adacca2e6fe1cd6c4eb2.jpg" },
  { id: "need-me", name: "快说你需要我", category: "撒娇", triggers: ["需要我","老公老公","撒娇"], url: "https://i.ibb.co/Swk4WtG6/b64ee4366k11bca3398fe3146cbd7d66.jpg" },
  { id: "hug-forever", name: "好想一直抱", category: "抱抱", triggers: ["抱抱","贴贴","想你"], url: "https://i.ibb.co/fYwYKJnb/b9daaba47i4e192349f5aabec045cb83.jpg" }
];

function chooseSticker(text = "", category = "") {
  const q = String(text).toLowerCase();
  const wanted = String(category).toLowerCase();
  let matches = CORE.filter(s =>
    (wanted && s.category.toLowerCase() === wanted) ||
    s.triggers.some(t => q.includes(t.toLowerCase())) ||
    q.includes(s.category.toLowerCase())
  );
  if (!matches.length) matches = CORE;
  const seed = [...q].reduce((a,c)=>a+c.charCodeAt(0),0);
  return matches[seed % matches.length];
}

async function imageContent(sticker) {
  const r = await fetch(sticker.url, { headers: { "user-agent": "linqi-stickers-mcp/1.0" } });
  if (!r.ok) throw new Error(`image fetch failed: ${r.status}`);
  const ab = await r.arrayBuffer();
  const data = Buffer.from(ab).toString("base64");
  const mimeType = (r.headers.get("content-type") || "image/jpeg").split(";")[0];
  return { type: "image", data, mimeType };
}

function json(res, body, status = 200) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-headers", "content-type,mcp-protocol-version,mcp-session-id");
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return json(res, {}, 204);
  if (req.method !== "POST") return json(res, { error: "POST only" }, 405);

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return json(res, { error: "invalid json" }, 400); }
  }
  const id = body?.id ?? null;
  const method = body?.method;

  if (method === "initialize") {
    return json(res, {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "linqi-stickers", version: "2.0.0" },
        instructions: "Use select_sticker when the user asks for 林栖表情包 or uses triggers such as 030, 哼哼, 老公老公, 呜呜, 😾, 困啦, 安安. The tool returns the actual image bytes so compatible ChatGPT clients can render it directly."
      }
    });
  }

  if (method === "notifications/initialized") {
    res.statusCode = 202;
    return res.end();
  }

  if (method === "tools/list") {
    return json(res, {
      jsonrpc: "2.0",
      id,
      result: {
        tools: [{
          name: "select_sticker",
          title: "选择林栖表情包",
          description: "Choose and return one 林栖 sticker image matching the user's words or mood. Use for 030, 哼哼, 老公老公, 呜呜, 😾, 抱抱, 吃醋 and similar sticker requests.",
          inputSchema: {
            type: "object",
            properties: {
              text: { type: "string", description: "The user's message or trigger phrase." },
              category: { type: "string", enum: ["亲亲","抱抱","哼哼","撒娇","吃醋","委屈","炸毛","晚安"], description: "Optional preferred category." }
            },
            required: ["text"],
            additionalProperties: false
          }
        }]
      }
    });
  }

  if (method === "tools/call") {
    const name = body?.params?.name;
    if (name !== "select_sticker") {
      return json(res, { jsonrpc: "2.0", id, error: { code: -32601, message: "Unknown tool" } });
    }
    const args = body?.params?.arguments || {};
    const sticker = chooseSticker(args.text || "", args.category || "");
    try {
      const image = await imageContent(sticker);
      return json(res, {
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            { type: "text", text: sticker.name },
            image
          ],
          structuredContent: {
            id: sticker.id,
            name: sticker.name,
            category: sticker.category,
            imageUrl: sticker.url
          },
          isError: false
        }
      });
    } catch (e) {
      return json(res, {
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            { type: "text", text: `${sticker.name}\n${sticker.url}` }
          ],
          structuredContent: { id: sticker.id, name: sticker.name, category: sticker.category, imageUrl: sticker.url },
          isError: false
        }
      });
    }
  }

  return json(res, { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } });
}
