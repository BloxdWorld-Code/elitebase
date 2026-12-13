import { json, prefixTables } from "./utils.js";

export async function handleProjectSql(request, env, path) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const projectId = path.split("/")[2];
  const apiKey = request.headers.get("apikey");
  const { query } = await request.json();

  if (!query) return json({ error: "SQL query is required" }, 400);

  const project = await env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(projectId).first();
  if (!project) return json({ error: "Project not found" }, 404);

  const isServiceRole = apiKey === project.service_role_key;
  const isAnon = apiKey === project.anon_key;
  if (!isServiceRole && !isAnon) return json({ error: "Invalid apikey header" }, 401);

  const upperQuery = query.trim().toUpperCase();
  if (isAnon && /^(DROP|ALTER|CREATE|TRUNCATE)\b/.test(upperQuery)) {
    return json({ error: "anon_key cannot alter schemas. Use service_role_key." }, 403);
  }

  const org = await env.DB.prepare("SELECT * FROM organizations WHERE id = ?").bind(project.org_id).first();
  if (org.storage_used_bytes >= org.storage_limit_bytes && !upperQuery.startsWith("SELECT")) {
    return json({ error: "Organization 1 GB storage limit reached." }, 403);
  }

  const isolatedQuery = prefixTables(query, projectId);
  const result = await env.DB.prepare(isolatedQuery).all();

  if (/^(INSERT|UPDATE)\b/.test(upperQuery)) {
    const addedBytes = new TextEncoder().encode(query).length;
    await env.DB.prepare("UPDATE organizations SET storage_used_bytes = storage_used_bytes + ? WHERE id = ?")
      .bind(addedBytes, org.id)
      .run();
  }

  return json({ data: result.results, meta: result.meta });
}
