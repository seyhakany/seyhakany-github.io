import { readFile } from "node:fs/promises";
import path from "node:path";
import { buildVcard } from "@/content/card";

export const dynamic = "force-static";

export async function GET() {
  const photo = await readFile(path.join(process.cwd(), "public/images/profile/kany.jpg"), "base64");
  return new Response(buildVcard(photo), { headers: { "Content-Type": "text/vcard; charset=utf-8" } });
}
