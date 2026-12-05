import { PAIR_COUNT } from "./constants.js?v=20261205-1951";
import { shuffle } from "./shuffle.js?v=20261205-1951";
/**
 * @typedef {{ pairId: string, label: string, imageUrl?: string }} CardDefinition
 * @typedef {{ instanceId: string, pairId: string, label: string, imageUrl?: string,
 *             isFlipped: boolean, isMatched: boolean }} CardInstance
 */
/**
 * Checks the manifest and logs a clear warning when it is not exactly
 * `PAIR_COUNT` unique pairIds. Returns true when the manifest is valid.
 * @param {CardDefinition[]} manifest
 * @param {{ warn: (...args: unknown[]) => void }} [logger]
 */
export function validateManifest(manifest, logger = console) {
  const problems = [];
  if (!Array.isArray(manifest)) {
    problems.push("manifest is not an array");
  } else {
    const ids = manifest.map((card) => card && card.pairId);
    const unique = new Set(ids.filter((id) => typeof id === "string" && id.trim() !== ""));
    if (manifest.length !== PAIR_COUNT) {
      problems.push(`expected exactly ${PAIR_COUNT} entries, found ${manifest.length}`);
    }
    if (unique.size !== ids.length) {
      problems.push("every entry needs a unique, non-empty pairId");
    }
    if (unique.size !== PAIR_COUNT) {
      problems.push(`expected ${PAIR_COUNT} unique pairIds, found ${unique.size}`);
    }
  }
  if (problems.length > 0) {
    logger.warn(`[memorygame] Card manifest problem: ${problems.join("; ")}. Check src/config/cards.js.`);
    return false;
  }
  return true;
}
/**
 * Duplicates every definition into two instances and shuffles them.
 * @param {CardDefinition[]} manifest
 * @param {() => number} [random]
 * @returns {CardInstance[]}
 */
export function createDeck(manifest, random = Math.random) {
  const instances = [];
  for (const def of manifest) {
    for (let copy = 0; copy < 2; copy += 1) {
      instances.push({
        instanceId: "",
        pairId: def.pairId,
        label: def.label,
        imageUrl: def.imageUrl || "",
        isFlipped: false,
        isMatched: false,
      });
    }
  }
  // Ids are assigned after shuffling so they reveal nothing about pairs.
  return shuffle(instances, random).map((card, idx) => ({ ...card, instanceId: `card-${String(idx + 1).padStart(2, "0")}` }));
}
