import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const generateRoomMakeover = async (base64Image: string, style: string) => {
  const model = "gemini-2.5-flash-image";
  
  const prompt = `Reimagine this room in ${style} interior design style. Keep the basic layout and structure of the room but change the furniture, colors, and decor to match the ${style} aesthetic. High quality, professional interior photography style.`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image.split(",")[1],
            mimeType: "image/png",
          },
        },
        { text: prompt },
      ],
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
};

export const refineDesign = async (
  originalImage: string,
  currentDesign: string,
  instruction: string,
  chatHistory: { role: string; parts: { text: string }[] }[]
) => {
  const model = "gemini-3.1-pro-preview";
  
  const systemInstruction = `You are an expert AI Interior Design Consultant. 
  The user has an original photo of their room and an AI-generated reimagined design.
  Your task is to help them refine the design based on their instructions.
  You should provide professional advice, suggest specific changes, and provide "shoppable links" (mock links for now, but formatted realistically).
  If the user asks for a visual change, acknowledge it and explain how it would look.
  Always be encouraging and helpful.`;

  const chat = ai.chats.create({
    model,
    config: {
      systemInstruction,
    },
    history: chatHistory,
  });

  const prompt = `Original Room Photo: [Attached]
  Current AI Design: [Attached]
  User Instruction: ${instruction}
  
  Please provide feedback and advice based on this instruction. If they want to change something specific, explain the design impact.`;

  const response = await chat.sendMessage({
    message: prompt,
  });

  return response.text;
};
