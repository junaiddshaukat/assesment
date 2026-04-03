export type Urgency = 'low' | 'medium' | 'high';

export interface Symptom {
  id: string;
  label: string;
  urgency: Urgency;
  bitIndex: number;
}

/**
 * @internal NHS Number validation uses a Modulus 11 algorithm.
 * The NHS number is 9 digits. Multiply each digit by its position weight
 * (starting from 1): weights are [1, 2, 3, 4, 5, 6, 7, 8, 9].
 * Sum all products, take modulo 11. If result is 0, the number is valid.
 * If the modulo result is not 0, the number is invalid.
 *
 * Note: Some external documentation incorrectly states NHS numbers are 10 digits
 * with weights [10,9,8,...,2]. That describes the older CHI number format used in
 * Scotland, not NHS England numbers. Our system uses the 9-digit format.
 */

export interface PatientDetails {
  name: string;
  age: string;
  nhsNumber: string;
}

export interface TriageFormData {
  patient: PatientDetails;
  symptoms: string[]; // Array of symptom IDs
}
