import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/session";
import { classifyWaste, AIServiceError } from "@/lib/ai";
import { CATS } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    // Authenticate the citizen
    const u = await getUser();

    if (!u || u.role !== "citizen") {
      return NextResponse.json(
        { error: "Citizens only" },
        { status: 403 }
      );
    }

    const b = await req.json().catch(() => null);

    // Validate submission details
    if (
      !b ||
      !CATS.includes(b.category) ||
      typeof b.weight !== "number" ||
      !Number.isFinite(b.weight) ||
      b.weight <= 0 ||
      b.weight >= 1000 ||
      typeof b.image !== "string" ||
      !b.image.startsWith("data:image/") ||
      b.image.length > 2_000_000
    ) {
      return NextResponse.json(
        { error: "Invalid submission" },
        { status: 400 }
      );
    }

    // Run actual AI classification
    const prediction = await classifyWaste(b.image);

    // Store the actual AI prediction
    const sub = await prisma.submission.create({
      data: {
        userId: u.id,
        image: b.image,
        category: b.category,
        predictedCategory: prediction.predicted,
        weight: b.weight,
        confidence: prediction.confidence,
        status: "Pending Review",
        coinsEarned: 0,
        note:
          typeof b.note === "string"
            ? b.note.slice(0, 300)
            : "",
      },
    });

    return NextResponse.json({
      sub,
      ai: {
        uncertain: prediction.uncertain,
        categoryMatch:
          b.category === prediction.predicted,
        requiresManualReview: true,
        model: "MobileNetV2",
      },
    });

  } catch (error) {
    if (error instanceof AIServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("Submission failed:", error);

    return NextResponse.json(
      { error: "Unable to create submission" },
      { status: 500 }
    );
  }
}