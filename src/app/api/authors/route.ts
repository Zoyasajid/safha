import { NextResponse } from "next/server";
import { getAuthors } from "@/lib/catalog";

export async function GET() {
  try {
    const authors = await getAuthors();
    return NextResponse.json({ authors });
  } catch (error) {
    console.error("Failed to read authors from Firebase:", error);
    return NextResponse.json(
      { error: "Unable to load authors." },
      { status: 500 },
    );
  }
}
