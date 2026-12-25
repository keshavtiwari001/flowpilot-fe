import { cookies } from "next/headers";

const API_URL = (process.env.API_URL || "").replace(/\/$/, "");

export async function serverApiGet(path) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  if (!cookieHeader) {
    return null;
  }

  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    return await res.json();
  } catch {
    return null;
  }
}

export async function getAccountSnapshot() {
  return serverApiGet("/api/me");
}

export async function getCurrentUser() {
  const snapshot = await getAccountSnapshot();
  return snapshot?.user || null;
}
