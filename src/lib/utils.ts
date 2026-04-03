import { Symptom, Urgency } from '@/types';
import { SYMPTOMS } from './data';

/**
 * Calculate the overall urgency based on selected symptoms
 * Returns the highest urgency level among selected symptoms
 */
export function calculateUrgency(selectedSymptomIds: string[]): Urgency {
  // TODO: Implement this function (Bonus)
  // Hint: Find the highest urgency among selected symptoms
  // Priority: high > medium > low
  return 'low';
}

/**
 * Get symptom details by ID
 */
export function getSymptomById(id: string): Symptom | undefined {
  return SYMPTOMS.find((s) => s.id === id);
}

/**
 * NHS Number Checksum — Modulus 11 Algorithm
 *
 * @param nhsNumber - 10-digit string (spaces/hyphens already stripped)
 * @returns true if the number passes the Modulus 11 checksum
 */
export function validateNHSNumber(nhsNumber: string): boolean {
  if (!/^\d{10}$/.test(nhsNumber)) return false;

  const weights = [10, 9, 8, 7, 6, 5, 4, 3, 2];
  const digits = nhsNumber.split('').map(Number);

  const weightedSum = weights.reduce(
    (sum, weight, i) => sum + digits[i] * weight,
    0,
  );

  const remainder = weightedSum % 11;
  let checkDigit = 11 - remainder;

  if (checkDigit === 11) checkDigit = 0;
  if (checkDigit === 10) return false;

  return checkDigit === digits[9];
}

/**
 * Compute a bitmask integer from selected symptom IDs.
 * Each symptom's bitIndex determines its bit position: bitmask = sum of 2^bitIndex.
 */
export function computeSymptomBitmask(selectedIds: string[]): number {
  return SYMPTOMS
    .filter((s) => selectedIds.includes(s.id))
    .reduce((mask, s) => mask + Math.pow(2, s.bitIndex), 0);
}

/**
 * Reverse a bitmask back into an array of symptom IDs.
 */
export function symptomsFromBitmask(bitmask: number): string[] {
  return SYMPTOMS
    .filter((s) => (bitmask & Math.pow(2, s.bitIndex)) !== 0)
    .map((s) => s.id);
}
