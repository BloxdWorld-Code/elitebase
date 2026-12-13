//
export const API_URL = "https://workers.dev";

export async function request(endpoint, method = "GET", body = null, customHeaders = {}) {
  const token = localStorage.getItem("eb_token");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...customHeaders,
  };

  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  return await res.json();
}
