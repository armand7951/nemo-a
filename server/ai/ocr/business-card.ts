import { nim } from "@/server/ai/client";

export interface BusinessCardData {
  name: string;
  company?: string;
  position?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  notes?: string;
}

export async function extractBusinessCard(
  imageBase64: string,
  mimeType: string = "image/jpeg"
): Promise<BusinessCardData> {
  const resp = await nim.chat.completions.create({
    model: "meta/llama-3.2-90b-vision-instruct",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: `data:${mimeType};base64,${imageBase64}` },
          },
          {
            type: "text",
            text: `Extract all contact information from this business card. Return ONLY valid JSON with these fields (omit fields that are not present on the card):
{"name":"Full Name","company":"Company Name","position":"Job Title","email":"email@example.com","phone":"+886-xxx","address":"full address","website":"https://..."}

If you cannot read the card clearly, return {"name":"Unknown","notes":"Card unclear"}`,
          },
        ],
      },
    ],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    response_format: { type: "json_object" } as any,
    max_tokens: 300,
    temperature: 0.1,
  });

  try {
    return JSON.parse(resp.choices[0].message.content ?? "{}") as BusinessCardData;
  } catch {
    return { name: "Unknown", notes: "Failed to parse card" };
  }
}
