import { json } from "./utils.js";

export async function handleProjects(request, env, user, origin) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const { org_id, name } = await request.json();
  if (!org_id || !name) return json({ error: "org_id and name required" }, 400);

  const org = await env.DB.prepare("SELECT * FROM organizations WHERE id = ? AND owner_id = ?")
    .bind(org_id, user.id)
    .first();
  if (!org) return json({ error: "Organization not found" }, 404);

  const countRes = await env.DB.prepare("SELECT COUNT(*) as count FROM projects WHERE org_id = ?")
    .bind(org_id)
    .first();

  if (countRes.count >= 4) {
    return json({ error: "Limit reached: Maximum 4 projects per organization." }, 403);
  }

  const id = "proj_" + crypto.randomUUID().slice(0, 8);
  const anonKey = "eb_anon_" + crypto.randomUUID().replace(/-/g, "");
  const serviceKey = "eb_service_" + crypto.randomUUID().replace(/-/g, "");

  await env.DB.prepare(
    "INSERT INTO projects (id, org_id, name, anon_key, service_role_key) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(id, org_id, name, anonKey, serviceKey)
    .run();

  return json({
    id,
    org_id,
    name,
    project_url: `${origin}/v1/${id}`,
    anon_key: anonKey,
    service_role_key: serviceKey,
  });
}
