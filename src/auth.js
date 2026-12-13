import { json, hashText } from "./utils.js";

export async function handleDashboardAuth(request, env, path) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const { email, password } = await request.json();
  if (!email || !password) return json({ error: "Email and password required" }, 400);

  const hash = await hashText(password);

  if (path === "/auth/signup") {
    const id = "usr_" + crypto.randomUUID().slice(0, 8);
    const token = crypto.randomUUID() + "-" + crypto.randomUUID();
    await env.DB.prepare("INSERT INTO users (id, email, password_hash, token) VALUES (?, ?, ?, ?)")
      .bind(id, email, hash, token)
      .run();
    return json({ user: { id, email }, token });
  }

  if (path === "/auth/login") {
    const user = await env.DB.prepare("SELECT * FROM users WHERE email = ? AND password_hash = ?")
      .bind(email, hash)
      .first();
    if (!user) return json({ error: "Invalid email or password" }, 401);
    return json({ user: { id: user.id, email: user.email }, token: user.token });
  }

  return json({ error: "Auth route not found" }, 404);
}
