import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { cloudinaryEnv } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await auth();
  if (!session?.user || session.user.role !== "PEGAWAI") {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const { cloudName, apiKey, apiSecret } = cloudinaryEnv();
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "Penyimpanan foto belum dikonfigurasi." },
      { status: 503 },
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `presensi/${session.user.id}`;
  const type = "authenticated";
  const signature = createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}&type=${type}${apiSecret}`)
    .digest("hex");

  return NextResponse.json({
    cloudName,
    apiKey,
    timestamp,
    folder,
    type,
    signature,
  });
}
