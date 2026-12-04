import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import express from "express";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const app = express();
app.use(express.json({ limit: "15mb" }));

function imagePart(value) {
  if (typeof value !== "string") return null;
  const match = value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return null;
  return { inlineData: { mimeType: match[1], data: match[2] } };
}

function fail(res, status, message) {
  return res.status(status).json({ error: message });
}

app.post("/api/generate", async (req, res) => {
  const image = imagePart(req.body?.image);
  const style = typeof req.body?.style === "string" ? req.body.style.trim() : "";
  if (!image) return fail(res, 400, "A PNG, JPEG, or WebP image is required.");
  if (!style || style.length > 120) return fail(res, 400, "Choose a design style up to 120 characters.");
  if (!process.env.GEMINI_API_KEY) return fail(res, 503, "AI service is not configured on the server.");

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ parts: [image, { text: `Reimagine this room in ${style} interior design style. Keep the basic room layout while updating furniture, colors, and decor. Return a high quality interior design image.` }] }],
    });
    const generated = result.candidates?.[0]?.content?.parts?.find((part) => part.inlineData)?.inlineData;
    if (!generated?.data) return fail(res, 502, "The AI service returned no image.");
    return res.json({ image: `data:${generated.mimeType || "image/png"};base64,${generated.data}` });
  } catch (error) {
    console.error("Image generation failed:", error instanceof Error ? error.message : "unknown error");
    return fail(res, 502, "Image generation failed. Please try again.");
  }
});

app.post("/api/refine", async (req, res) => {
  const original = imagePart(req.body?.originalImage);
  const design = imagePart(req.body?.currentDesign);
  const instruction = typeof req.body?.instruction === "string" ? req.body.instruction.trim() : "";
  if (!original || !design) return fail(res, 400, "Both room and design images must be valid PNG, JPEG, or WebP images.");
  if (!instruction || instruction.length > 2000) return fail(res, 400, "Enter an instruction up to 2,000 characters.");
  if (!process.env.GEMINI_API_KEY) return fail(res, 503, "AI service is not configured on the server.");

  try {
    const history = Array.isArray(req.body?.chatHistory)
      ? req.body.chatHistory.slice(-12).flatMap((item) => {
          const role = item?.role === "model" ? "model" : item?.role === "user" ? "user" : null;
          const text = Array.isArray(item?.parts) ? item.parts.map((part) => part?.text).filter((value) => typeof value === "string").join(" ").slice(0, 2000) : "";
          return role && text ? [{ role, parts: [{ text }] }] : [];
        })
      : [];
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [...history, { role: "user", parts: [original, design, { text: `You are an interior design consultant. Give practical advice on the requested visual changes. Do not invent real product links. User instruction: ${instruction}` }] }],
      config: { systemInstruction: "Give concise, practical interior design advice. Clearly label any estimates and never claim that mock product links are real." },
    });
    return res.json({ text: result.text || "No advice was returned." });
  } catch (error) {
    console.error("Design refinement failed:", error instanceof Error ? error.message : "unknown error");
    return fail(res, 502, "Design refinement failed. Please try again.");
  }
});

const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
app.use(vite.middlewares);
const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`App ready at http://localhost:${port}`));
