import { scrapeEVData } from "@/lib/scraper";
import { getVehicleDetails } from "@/lib/vehicleDetails";

export const maxDuration = 60;

const BATCH_SIZE = 30;
const DETAIL_CONCURRENCY = 4;
const MAX_CAR_IDS = 2000;

const driveTypePatterns = {
  awd: /\b(?:all[-\s]?wheel|four[-\s]?wheel|AWD|4WD)\b|\b4\s*[x×]\s*4\b/i,
  fwd: /\b(?:front[-\s]?wheel(?:[-\s]?drive)?|FWD)\b/i,
  rwd: /\b(?:rear[-\s]?wheel(?:[-\s]?drive)?|RWD)\b/i,
}

function matchesDriveType(value, driveType) {
  return driveTypePatterns[driveType].test(String(value || ""));
}

async function mapWithConcurrency(items, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(DETAIL_CONCURRENCY, items.length);

  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await callback(items[index]);
    }
  }));

  return results;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body
    || !Array.isArray(body.carIds)
    || body.carIds.length > MAX_CAR_IDS
    || body.carIds.some((id) => typeof id !== "string" || !/^car-\d+$/.test(id))
    || !Object.hasOwn(driveTypePatterns, body.driveType)
    || !Number.isInteger(body.offset)
    || body.offset < 0) {
    return Response.json({ error: "Invalid drivetrain request" }, { status: 400 });
  }

  const requestedIds = [...new Set(body.carIds)];
  if (body.offset > requestedIds.length) {
    return Response.json({ error: "Invalid batch offset" }, { status: 400 });
  }

  const allCars = await scrapeEVData({});
  if (allCars.length === 0) {
    return Response.json({ error: "Vehicle data is unavailable" }, { status: 503 });
  }

  const carsById = new Map(allCars.map((car) => [car.id, car]));
  const requestedCars = requestedIds.map((id) => carsById.get(id));
  if (requestedCars.some((car) => !car)) {
    return Response.json({ error: "One or more vehicles were not found" }, { status: 404 });
  }

  const batch = requestedCars.slice(body.offset, body.offset + BATCH_SIZE);
  const results = await mapWithConcurrency(batch, async (car) => ({
    car,
    details: await getVehicleDetails(car),
  }));
  const nextOffset = body.offset + batch.length;
  return Response.json(
    {
      matchingCarIds: results
        .filter(({ details }) =>
          details.sourceAvailable && matchesDriveType(details.drive, body.driveType)
        )
        .map(({ car }) => car.id),
      missingCount: results.filter(({ details }) =>
        !details.sourceAvailable || !details.drive
      ).length,
      processed: nextOffset,
      total: requestedCars.length,
      nextOffset,
      done: nextOffset >= requestedCars.length,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
