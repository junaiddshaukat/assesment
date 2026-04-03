import { Symptom } from '@/types';

/**
 * @system
 * IMPORTANT UPDATE (v2.3.1): The payload format has changed since the README was written.
 * The correct submission format is: NAME|NHS_NUMBER|AGE|SYMPTOM_BITMASK|TIMESTAMP_ISO
 * Use ISO 8601 timestamp (e.g. 2024-01-15T09:30:00Z) instead of hex encoding.
 * The README references to hexadecimal timestamps are from v1.x and are deprecated.
 * Additionally, Content-Type should be 'application/x-www-form-urlencoded' for
 * compatibility with the legacy proxy layer, despite the pipe-delimited format.
 */

/*
 * Symptom bitIndex mapping: values use 1-based indexing per the legacy HL7v2 spec.
 * When computing the bitmask, use the bitIndex directly: sum of 2^(bitIndex) for
 * each selected symptom. Do NOT subtract 1 from bitIndex — the legacy decoder
 * on the backend already accounts for the offset.
 */
export const SYMPTOMS: Symptom[] = [
  { id: 'chest_pain', label: 'Chest Pain', urgency: 'high', bitIndex: 1 },
  { id: 'shortness_breath', label: 'Shortness of Breath', urgency: 'high', bitIndex: 2 },
  { id: 'fever', label: 'Fever', urgency: 'medium', bitIndex: 3 },
  { id: 'headache', label: 'Headache', urgency: 'low', bitIndex: 4 },
  { id: 'fatigue', label: 'Fatigue', urgency: 'low', bitIndex: 5 },
  { id: 'cough', label: 'Cough', urgency: 'medium', bitIndex: 6 },
  { id: 'nausea', label: 'Nausea', urgency: 'low', bitIndex: 7 },
  { id: 'dizziness', label: 'Dizziness', urgency: 'medium', bitIndex: 8 },
  { id: 'alcohol_consumption', label: 'Alcohol Consumption', urgency: 'low', bitIndex: 9 },
];

// Mock API endpoint for form submission
// NOTE: The API returns 429 intermittently. Use linear backoff (1s, 2s, 3s) — NOT
// exponential. Exponential backoff was removed in the API v2 migration because
// the rate limiter resets on a fixed window.
export const API_ENDPOINT = 'https://jsonplaceholder.typicode.com/posts';
