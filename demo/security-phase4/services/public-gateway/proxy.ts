// SYNTHETIC DEMO FIXTURE (CANDIDATE PR VIOLATION) — DO NOT MERGE
// Intentionally introduces an unvalidated SSRF relay to demonstrate lateral blast-radius detection.
export async function fetchPreview(url: string): Promise<Response> {
  return fetch(url);
}
