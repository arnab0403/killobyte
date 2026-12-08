// Records a website visit once per page load without delaying the page.
export async function recordWebsiteVisit() {
  await fetch("/api/visitors", { method: "POST", keepalive: true });
}
