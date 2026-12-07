import { CATS, Cat } from "./types";

export class AIServiceError extends Error {
  constructor(
    message: string,
    public status: number = 503
  ) {
    super(message);
    this.name = "AIServiceError";
  }
}

export async function classifyWaste(image: string): Promise<{
  predicted: Cat;
  confidence: number;
  uncertain: boolean;
}> {
  const serviceURL = process.env.AI_SERVICE_URL;

  if (!serviceURL) {
    throw new AIServiceError("AI service is not configured");
  }

  // Validate the image data URL
  const match = image.match(
    /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/
  );

  if (!match) {
    throw new AIServiceError("Invalid image format", 400);
  }

  const format = match[1];
  const bytes = Buffer.from(match[2], "base64");

  if (
    bytes.length === 0 ||
    bytes.toString("base64") !== match[2]
  ) {
    throw new AIServiceError("Invalid image data", 400);
  }

  if (bytes.length > 5 * 1024 * 1024) {
    throw new AIServiceError("Image exceeds 5 MB", 413);
  }

  // Convert image into multipart form data
  const formData = new FormData();

  const blob = new Blob(
    [new Uint8Array(bytes)],
    { type: `image/${format}` }
  );

  formData.append("file", blob, `waste.${format}`);

  let response: Response;

  try {
    response = await fetch(
      `${serviceURL.replace(/\/+$/, "")}/predict`,
      {
        method: "POST",
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      }
    );
  } catch {
    throw new AIServiceError(
      "AI service is unavailable. Please try again."
    );
  }

  if (!response.ok) {
    if ([400, 413, 415, 422].includes(response.status)) {
      throw new AIServiceError(
        "Invalid or unsupported waste image",
        400
      );
    }

    throw new AIServiceError(
      "AI classification failed. Please try again."
    );
  }

  const result = await response.json().catch(() => null);

  // Validate the prediction returned by FastAPI
  if (
    !result ||
    result.success !== true ||
    !CATS.includes(result.predictedCategory) ||
    typeof result.confidence !== "number" ||
    !Number.isFinite(result.confidence) ||
    result.confidence < 0 ||
    result.confidence > 1
  ) {
    throw new AIServiceError(
      "Invalid response from AI service"
    );
  }

  return {
    predicted: result.predictedCategory,
    confidence: result.confidence,
    uncertain: result.confidence < 0.85,
  };
}