import { corsHeaders, json } from "./utils.js";
import { handleDashboardAuth } from "./auth.js";
import { handleOrgs } from "./orgs.js";
import { handleProjects } from "./projects.js";
import { handleProjectSql } from "./sql.js";
import { handleProjectAuth } from "./projectAuth.js";

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // 1. Dashboard User Auth
      if (path.startsWith("/auth/")) {
        return await handleDashboardAuth(request, env, path);
      }

      // 2. Client App End-User Auth (/v1/:projectId/auth/signup or /login)
      if (path.match(/^\/v1\/[a-zA-Z0-9_]+\/auth\//)) {
        return await handleProjectAuth(request, env, path);
      }

      // 3. Client App SQL Execution (/v1/:projectId/sql)
      if (path.match(/^\/v1\/[a-zA-Z0-9_]+\/sql$/)) {
        return await handleProjectSql(request, env, path);
      }

      // 4. Authenticate Dashboard Session for Management Routes
      const token = request.headers.get("Authorization")?.replace("Bearer ", "") || "";
      const user = await env.DB.prepare("SELECT * FROM users WHERE token = ?").bind(token).first();
      if (!user) return json({ error: "Unauthorized" }, 401);

      if (path === "/dashboard" && request.method === "GET") {
        const orgs = await env.DB.prepare("SELECT * FROM organizations WHERE owner_id = ?").bind(user.id).all();
        const projects = await env.DB.prepare(
          "SELECT p.* FROM projects p JOIN organizations o ON p.org_id = o.id WHERE o.owner_id = ?"
        ).bind(user.id).all();
        return json({ orgs: orgs.results, projects: projects.results });
      }

      if (path.startsWith("/orgs")) return await handleOrgs(request, env, user);
      if (path.startsWith("/projects")) return await handleProjects(request, env, user, url.origin);

      return json({ error: "Route not found" }, 404);
    } catch (err) {
      return json({ error: err.message }, 500);
    }
  },
};
