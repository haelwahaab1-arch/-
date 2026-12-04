type RefinementInput = { role: string; parts: { text: string }[] }[];

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "The AI request failed.");
  return result as T;
}

export async function generateRoomMakeover(image: string, style: string): Promise<string> {
  const result = await postJson<{ image: string }>("/api/generate", { image, style });
  return result.image;
}

export async function refineDesign(
  originalImage: string,
  currentDesign: string,
  instruction: string,
  chatHistory: RefinementInput,
): Promise<string> {
  const result = await postJson<{ text: string }>("/api/refine", {
    originalImage,
    currentDesign,
    instruction,
    chatHistory,
  });
  return result.text;
}
