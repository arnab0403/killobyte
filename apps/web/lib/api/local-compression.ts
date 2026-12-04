// Uploads one anonymous local image without adding it to account totals.
export function requestLocalCompression(file: File, contentType: string) {
  return fetch("/api/local-compression", {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: file,
  });
}
