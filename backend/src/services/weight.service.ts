import { prisma } from "../config/prisma.js";
import type { WeightRecord } from "../generated/prisma/client.js";
import { toDate, toISO } from "../utils/dates.js";
import { notFound } from "../utils/http-error.js";
import { round } from "../utils/nutrition.js";
import type { WeightInput } from "../validators/tracking.js";

const toRecord = (record: WeightRecord) => ({
  id: record.id,
  weight: record.weight.toNumber(),
  recordedAt: toISO(record.recordedAt),
  notes: record.notes,
});

const toData = (input: WeightInput) => ({ ...input, recordedAt: toDate(input.recordedAt) });

export async function getWeights(userId: string) {
  const rows = await prisma.weightRecord.findMany({ where: { userId }, orderBy: [{ recordedAt: "asc" }, { createdAt: "asc" }] });
  const records = rows.map(toRecord);
  const starting = records[0] ?? null;
  const current = records.at(-1) ?? null;
  return { records, starting, current, difference: starting && current ? round(current.weight - starting.weight) : null };
}

export async function createWeight(userId: string, input: WeightInput) {
  return toRecord(await prisma.weightRecord.create({ data: { ...toData(input), userId } }));
}

export async function updateWeight(userId: string, id: string, input: WeightInput) {
  if (!(await prisma.weightRecord.count({ where: { id, userId } }))) throw notFound("Weight record");
  return toRecord(await prisma.weightRecord.update({ where: { id, userId }, data: toData(input) }));
}

export async function deleteWeight(userId: string, id: string) {
  const { count } = await prisma.weightRecord.deleteMany({ where: { id, userId } });
  if (!count) throw notFound("Weight record");
}
