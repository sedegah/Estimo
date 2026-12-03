import { NextResponse } from "next/server";
import { CATALOGUE_MATERIALS } from "@/lib/data/catalogue";

export const dynamic = "force-dynamic";

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Search the bundled catalogue for the header palette, cheapest useful match first. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().slice(0, 80);
  const terms = normalize(query).split(" ").filter((term) => term.length > 1);

  if (!terms.length) {
    return NextResponse.json({ materials: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const materialMatches = CATALOGUE_MATERIALS.map((material) => {
    const name = normalize(material.name);
    const spec = normalize(material.spec);
    const category = normalize(material.category);
    const keywords = normalize(material.keywords.join(" "));
    let score = 0;

    for (const term of terms) {
      if (name.includes(term)) score += 10;
      if (keywords.includes(term)) score += 7;
      if (spec.includes(term)) score += 4;
      if (category.includes(term)) score += 2;
    }
    if (name.includes(normalize(query))) score += 20;

    return { material, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.material.name.localeCompare(b.material.name))
    .slice(0, 6)
    .map(({ material }) => ({
      id: material.id,
      name: material.name,
      category: material.category,
      unit: material.unit,
    }));

  return NextResponse.json(
    { materials: materialMatches },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
