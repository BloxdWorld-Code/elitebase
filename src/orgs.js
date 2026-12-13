import { json } from "./utils.js";

export async function handleOrgs(request, env, user) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const countRes = await env.DB.prepare("SELECT COUNT(*) as count FROM organizations WHERE owner_id = ?")
    .bind(user.id)
    .first();

  if (countRes.count >= 2) {
    return json({ error: "Limit reached: Maximum 2 organizations per user." }, 403);
  }

  const { name } = await request.json();
  if (!name) return json({ error: "Organization name required" }, 400);

  const id = "org_" + crypto.randomUUID().slice(0, 8);
  await env.DB.prepare("INSERT INTO organizations (id, name, owner_id) VALUES (?, ?, ?)")
    .bind(id, name, user.id)
    .run();

  return json({ id, name, storage_used_bytes: 0, storage_limit_bytes: 1073741824 });
}
