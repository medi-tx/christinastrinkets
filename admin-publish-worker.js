/**
 * Cloudflare Worker publish endpoint for RedneckBoujjie admin.
 *
 * Lets the admin panel "Save for everyone" without a GitHub token on each device.
 * Deploy this worker, then set CONFIG.publishEndpoint in app.js to the worker URL.
 *
 * Required Worker secrets/vars (Cloudflare dashboard -> Worker -> Settings):
 *   GITHUB_TOKEN  (secret) - GitHub fine-grained/classic token with Contents: Read+Write for medi-tx/christinastrinkets
 *   ADMIN_PASSWORD (secret) - RedneckBoujjie6 (or your chosen password)
 *   GH_OWNER      (var/secret, optional) default: medi-tx
 *   GH_REPO       (var/secret, optional) default: christinastrinkets
 *   GH_BRANCH     (var/secret, optional) default: main
 *   ALLOWED_ORIGIN (var/secret, optional) default: *  (set to https://www.redneckboujjie.com for tighter security)
 */
export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || "*";
    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405, cors);

    const owner = env.GH_OWNER || "medi-tx";
    const repo = env.GH_REPO || "christinastrinkets";
    const branch = env.GH_BRANCH || "main";
    const token = env.GITHUB_TOKEN;
    const adminPassword = env.ADMIN_PASSWORD || "";

    if (!token) return json({ ok: false, error: "Server missing GITHUB_TOKEN" }, 500, cors);

    const contentType = request.headers.get("content-type") || "";
    try {
      if (contentType.includes("multipart/form-data")) {
        const form = await request.formData();
        const action = String(form.get("action") || "");
        const password = String(form.get("password") || "");
        if (!safeEq(password, adminPassword)) return json({ ok: false, error: "Wrong admin password" }, 401, cors);
        if (action !== "upload") return json({ ok: false, error: "Unknown action" }, 400, cors);

        const file = form.get("file");
        const name = sanitizeName(String(form.get("name") || "upload.jpg"));
        if (!file || typeof file.arrayBuffer !== "function") return json({ ok: false, error: "Missing file" }, 400, cors);
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (bytes.byteLength > 5 * 1024 * 1024) return json({ ok: false, error: "Image too large (max 5MB)" }, 400, cors);
        const path = `assets/uploads/${name}`;
        await ghPut({ owner, repo, branch, token, path, contentBase64: toBase64(bytes), message: `Upload site image ${name}` });
        return json({ ok: true, path }, 200, cors);
      }

      const body = await request.json();
      const action = String(body.action || "");
      const password = String(body.password || "");
      if (!safeEq(password, adminPassword)) return json({ ok: false, error: "Wrong admin password" }, 401, cors);
      if (action !== "publish") return json({ ok: false, error: "Unknown action" }, 400, cors);

      const data = body.data;
      if (!data || !Array.isArray(data.products) || !Array.isArray(data.portfolio)) {
        return json({ ok: false, error: "Invalid site data" }, 400, cors);
      }
      if (data.inventory && !Array.isArray(data.inventory)) {
        return json({ ok: false, error: "Invalid inventory data" }, 400, cors);
      }

      const payload = {
        version: 1,
        updatedAt: new Date().toISOString(),
        products: data.products,
        portfolio: data.portfolio,
        inventory: Array.isArray(data.inventory) ? data.inventory : [],
      };
      const jsonText = JSON.stringify(payload, null, 2) + "\n";
      const contentBase64 = toBase64(new TextEncoder().encode(jsonText));
      await ghPut({ owner, repo, branch, token, path: "site-data.json", contentBase64, message: "Update site content (admin publish)" });
      return json({ ok: true }, 200, cors);
    } catch (err) {
      return json({ ok: false, error: String(err && err.message || err) }, 500, cors);
    }
  }
};

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...headers } });
}

function safeEq(a, b) {
  const aa = String(a); const bb = String(b);
  if (aa.length !== bb.length) return false;
  let out = 0;
  for (let i = 0; i < aa.length; i++) out |= aa.charCodeAt(i) ^ bb.charCodeAt(i);
  return out === 0;
}

function sanitizeName(name) {
  const clean = name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return clean || `upload-${Date.now()}.jpg`;
}

function toBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function ghPut({ owner, repo, branch, token, path, contentBase64, message }) {
  const api = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(path).replace(/%2F/g, "/")}`;
  const headers = {
    "Accept": "application/vnd.github+json",
    "Authorization": `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "redneckboujjie-admin-publisher"
  };

  let sha = undefined;
  const getRes = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers });
  if (getRes.ok) {
    const cur = await getRes.json();
    sha = cur.sha;
  }

  const body = { message, content: contentBase64, branch };
  if (sha) body.sha = sha;
  const putRes = await fetch(api, { method: "PUT", headers, body: JSON.stringify(body) });
  const out = await putRes.json().catch(() => ({}));
  if (!putRes.ok) {
    throw new Error(out && out.message ? out.message : `GitHub API error ${putRes.status}`);
  }
  return out;
}
