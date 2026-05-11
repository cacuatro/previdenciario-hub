const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function sendChat(message: string) {
  const res = await fetch(`${API}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getChatHistory() {
  const res = await fetch(`${API}/api/chat/history`);
  return res.json();
}

export async function getInstagramStatus() {
  const res = await fetch(`${API}/api/instagram/status`);
  return res.json();
}

export async function getInstagramPosts() {
  const res = await fetch(`${API}/api/instagram/posts`);
  return res.json();
}

export async function generatePost(topic?: string) {
  const res = await fetch(`${API}/api/instagram/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function publishPost(postId: number) {
  const res = await fetch(`${API}/api/instagram/publish/${postId}`, {
    method: "POST",
  });
  return res.json();
}

export async function getTopics() {
  const res = await fetch(`${API}/api/instagram/topics`);
  return res.json();
}

export async function getSchedulerStatus() {
  const res = await fetch(`${API}/api/scheduler/status`);
  return res.json();
}

export async function runSchedulerNow() {
  const res = await fetch(`${API}/api/scheduler/run-now`, { method: "POST" });
  return res.json();
}

export async function updateSchedule(cron: string) {
  const res = await fetch(`${API}/api/scheduler/update`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cron }),
  });
  return res.json();
}

export async function getHealth() {
  const res = await fetch(`${API}/api/health`);
  return res.json();
}
