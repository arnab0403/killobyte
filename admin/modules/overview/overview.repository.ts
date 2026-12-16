import "server-only";

import { getDatabase } from "@/lib/database";

type CompressionTotals = { images: number; bytesSaved: number };

// Adds up the images and bytes saved in one collection.
async function sumCollection(name: string, filter: object, images: object): Promise<CompressionTotals> {
  const [totals] = await getDatabase().collection(name).aggregate<CompressionTotals>([
    { $match: filter },
    { $group: { _id: null, images, bytesSaved: { $sum: { $subtract: ["$originalBytes", "$optimizedBytes"] } } } },
    { $project: { _id: 0 } },
  ]).toArray();
  return totals ?? { images: 0, bytesSaved: 0 };
}

// Totals everything signed-in accounts have compressed, from Google Drive and from their devices.
export async function sumAccountCompression(): Promise<CompressionTotals> {
  const [drive, device] = await Promise.all([
    sumCollection("optimizationResults", {}, { $sum: 1 }),
    sumCollection("uploadCompressionUsage", { userId: { $ne: null } }, { $sum: "$images" }),
  ]);
  return { images: drive.images + device.images, bytesSaved: drive.bytesSaved + device.bytesSaved };
}
