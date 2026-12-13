export function createClient(projectUrl, apiKey) {
  return {
    async sql(query) {
      const res = await fetch(`${projectUrl}/sql`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: apiKey },
        body: JSON.stringify({ query }),
      });
      return await res.json();
    },
    auth: {
      async signUp(email, password) {
        const res = await fetch(`${projectUrl}/auth/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: apiKey },
          body: JSON.stringify({ email, password }),
        });
        return await res.json();
      },
      async signIn(email, password) {
        const res = await fetch(`${projectUrl}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: apiKey },
          body: JSON.stringify({ email, password }),
        });
        return await res.json();
      },
      async getUser(accessToken) {
        const res = await fetch(`${projectUrl}/auth/user`, {
          method: "GET",
          headers: { apikey: apiKey, Authorization: `Bearer ${accessToken}` },
        });
        return await res.json();
      },
    },
  };
}
