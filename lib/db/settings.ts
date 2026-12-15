import { eq, inArray } from "drizzle-orm";
import { getDb } from "./index";
import { siteSettings } from "./schema";

// Read one studio-editable setting, or null when it hasn't been saved.
export async function getSetting(key: string): Promise<string | null> {
  const rows = await getDb()
    .select({ value: siteSettings.value })
    .from(siteSettings)
    .where(eq(siteSettings.key, key))
    .limit(1);
  return rows[0]?.value ?? null;
}

// Read several settings at once, as a key → value map (missing keys omitted).
export async function getSettings(
  keys: string[]
): Promise<Record<string, string>> {
  if (keys.length === 0) return {};
  const rows = await getDb()
    .select()
    .from(siteSettings)
    .where(inArray(siteSettings.key, keys));
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

// Save a setting (insert or overwrite). An empty value deletes it, so readers
// fall back to their built-in default.
export async function setSetting(key: string, value: string): Promise<void> {
  const db = getDb();
  if (!value) {
    await db.delete(siteSettings).where(eq(siteSettings.key, key));
    return;
  }
  await db
    .insert(siteSettings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value, updatedAt: new Date() },
    });
}
