import { json, hashText } from "./utils.js";

export async function handleProjectAuth(request, env, path) {
  const parts = path.split("/");
  const projectId = parts[2];
  const action = parts[4]; // signup | login | user

  const apiKey = request.headers.get("apikey");
  const project = await env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(projectId).first();
  if (!project) return json({ error: "Project not found" }, 404);

  if (apiKey !== project.anon_key && apiKey !== project.service_role_key) {
    return json({ error: "Invalid apikey header" }, 401);
  }

  if (action === "signup" && request.method === "POST") {
    const { email, password } = await request.json();
    const id = "pusr_" + crypto.randomUUID().slice(0, 8);
    const hash = await hashText(password);
    const accessToken = "eb_jwt_" + crypto.randomUUID().replace(/-/g, "");

    await env.DB.prepare(
      "INSERT INTO project_users (id, project_id, email, password_hash, access_token) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(id, projectId, email, hash, accessToken)
      .run();

    return json({ user: { id, email }, access_token: accessToken });
  }

  if (action === "login" && request.method === "POST") {
    const { email, password } = await request.json();
    const hash = await hashText(password);
    const user = await env.DB.prepare(
      "SELECT * FROM project_users WHERE project_id = ? AND email = ? AND password_hash = ?"
    )
      .bind(projectId, email, hash)
      .first();

    if (!user) return json({ error: "Invalid credentials" }, 401);
    return json({ user: { id: user.id, email: user.email }, access_token: user.access_token });
  }

  if (action === "user" && request.method === "GET") {
    const bearer = request.headers.get("Authorization")?.replace("Bearer ", "") || "";
    const user = await env.DB.prepare(
      "SELECT id, email, created_at FROM project_users WHERE project_id = ? AND access_token = ?"
    )
      .bind(projectId, bearer)
      .first();

    if (!user) return json({ error: "Invalid user token" }, 401);
    return json({ user });
  }

  return json({ error: "Project auth endpoint not found" }, 404);
}
