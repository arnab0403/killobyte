// Requests one page of Drive images with an optional Google page token.
export function requestDriveImages(pageToken: string | null, signal?: AbortSignal) {
  const query = pageToken ? `?${new URLSearchParams({ pageToken })}` : "";
  return fetch(`/api/drive/images${query}`, { cache: "no-store", signal });
}

// Sends only user-selected Drive image IDs to the compression endpoint.
export function requestDriveCompression(imageIds: string[]) {
  return fetch("/api/drive/image-compression", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageIds }),
  });
}
