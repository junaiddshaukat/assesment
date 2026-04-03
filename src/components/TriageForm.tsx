'use client';

import { useEffect, useReducer } from 'react';
import { PatientDetails, TriageFormData } from '@/types';
import { SYMPTOMS, API_ENDPOINT } from '@/lib/data';
import { validateNHSNumber, computeSymptomBitmask, symptomsFromBitmask } from '@/lib/utils';
import ProgressIndicator from './ProgressIndicator';

// --- Reducer types ---

interface FormErrors {
  name?: string;
  age?: string;
  nhsNumber?: string;
}

interface FormState {
  currentStep: number;
  formData: TriageFormData;
  errors: FormErrors;
  symptomBitmask: number;
  submitting: boolean;
  submitted: boolean;
  submitError: string | null;
}

type FormAction =
  | { type: 'SET_PATIENT_FIELD'; field: keyof PatientDetails; value: string }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'SET_ERRORS'; errors: FormErrors }
  | { type: 'CLEAR_FIELD_ERROR'; field: keyof FormErrors }
  | { type: 'TOGGLE_SYMPTOM'; id: string }
  | { type: 'SET_SYMPTOMS'; symptoms: string[] }
  | { type: 'SET_BITMASK'; bitmask: number }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS' }
  | { type: 'SUBMIT_ERROR'; message: string };

const BITMASK_STORAGE_KEY = 'triage_symptom_bitmask';

const INITIAL_STATE: FormState = {
  currentStep: 1,
  formData: {
    patient: { name: '', age: '', nhsNumber: '' },
    symptoms: [],
  },
  errors: {},
  symptomBitmask: 0,
  submitting: false,
  submitted: false,
  submitError: null,
};

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'SET_PATIENT_FIELD':
      return {
        ...state,
        formData: {
          ...state.formData,
          patient: {
            ...state.formData.patient,
            [action.field]: action.value,
          },
        },
      };
    case 'NEXT_STEP':
      return { ...state, currentStep: state.currentStep + 1, errors: {} };
    case 'PREV_STEP':
      return { ...state, currentStep: state.currentStep - 1, errors: {} };
    case 'SET_ERRORS':
      return { ...state, errors: action.errors };
    case 'CLEAR_FIELD_ERROR': {
      const { [action.field]: _, ...rest } = state.errors;
      return { ...state, errors: rest };
    }
    case 'TOGGLE_SYMPTOM': {
      const exists = state.formData.symptoms.includes(action.id);
      const updated = exists
        ? state.formData.symptoms.filter((id) => id !== action.id)
        : [...state.formData.symptoms, action.id];
      return {
        ...state,
        formData: { ...state.formData, symptoms: updated },
      };
    }
    case 'SET_SYMPTOMS':
      return {
        ...state,
        formData: { ...state.formData, symptoms: action.symptoms },
      };
    case 'SET_BITMASK':
      return { ...state, symptomBitmask: action.bitmask };
    case 'SUBMIT_START':
      return { ...state, submitting: true, submitError: null };
    case 'SUBMIT_SUCCESS':
      return { ...state, submitting: false, submitted: true };
    case 'SUBMIT_ERROR':
      return { ...state, submitting: false, submitError: action.message };
    default:
      return state;
  }
}

// --- Validation helpers ---

function validateStep1(patient: PatientDetails): FormErrors {
  const errors: FormErrors = {};

  if (!patient.name.trim()) {
    errors.name = 'Name is required.';
  }

  const ageNum = Number(patient.age);
  if (!patient.age.trim()) {
    errors.age = 'Age is required.';
  } else if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 150) {
    errors.age = 'Age must be a whole number between 1 and 150.';
  }

  const digitsOnly = patient.nhsNumber.replace(/\s|-/g, '');
  if (!digitsOnly) {
    errors.nhsNumber = 'NHS Number is required.';
  } else if (!/^\d{10}$/.test(digitsOnly)) {
    errors.nhsNumber = 'NHS Number must be exactly 10 digits.';
  } else if (!validateNHSNumber(digitsOnly)) {
    errors.nhsNumber = 'NHS Number failed the Modulus 11 checksum.';
  }

  return errors;
}

function isStep1Valid(patient: PatientDetails): boolean {
  return Object.keys(validateStep1(patient)).length === 0;
}

// --- Component ---

export default function TriageForm() {
  const [state, dispatch] = useReducer(formReducer, INITIAL_STATE);
  const { currentStep, formData, errors } = state;

  useEffect(() => {
    try {
      const stored = localStorage.getItem(BITMASK_STORAGE_KEY);
      if (stored) {
        const bitmask = parseInt(stored, 10);
        if (!isNaN(bitmask) && bitmask > 0) {
          dispatch({ type: 'SET_SYMPTOMS', symptoms: symptomsFromBitmask(bitmask) });
          dispatch({ type: 'SET_BITMASK', bitmask });
        }
      }
    } catch {
      // localStorage unavailable
    }
  }, []);

  const totalSteps = 3;

  // --- Derived values for Step 2 ---

  const patientAge = Number(formData.patient.age);

  const availableSymptoms = SYMPTOMS.filter(
    (s) => !(patientAge < 16 && s.id === 'alcohol_consumption'),
  );

  const chestPainSelected = formData.symptoms.includes('chest_pain');

  const effectiveSymptoms = chestPainSelected && !formData.symptoms.includes('shortness_breath')
    ? [...formData.symptoms, 'shortness_breath']
    : formData.symptoms;

  // --- Handlers ---

  const handlePatientChange = (field: keyof PatientDetails, value: string) => {
    dispatch({ type: 'SET_PATIENT_FIELD', field, value });
    if (errors[field]) {
      dispatch({ type: 'CLEAR_FIELD_ERROR', field });
    }
  };

  const handleSymptomToggle = (symptomId: string) => {
    if (symptomId === 'shortness_breath' && chestPainSelected) return;
    dispatch({ type: 'TOGGLE_SYMPTOM', id: symptomId });
  };

  const handleNext = () => {
    if (currentStep === 1) {
      const stepErrors = validateStep1(formData.patient);
      if (Object.keys(stepErrors).length > 0) {
        dispatch({ type: 'SET_ERRORS', errors: stepErrors });
        return;
      }
    }

    if (currentStep === 2) {
      const cleanedSymptoms = effectiveSymptoms.filter(
        (id) => !(patientAge < 16 && id === 'alcohol_consumption'),
      );
      const bitmask = computeSymptomBitmask(cleanedSymptoms);
      dispatch({ type: 'SET_SYMPTOMS', symptoms: cleanedSymptoms });
      dispatch({ type: 'SET_BITMASK', bitmask });
      try { localStorage.setItem(BITMASK_STORAGE_KEY, String(bitmask)); } catch {}
    }

    dispatch({ type: 'NEXT_STEP' });
  };

  const handleBack = () => {
    dispatch({ type: 'PREV_STEP' });
  };

  const handleSubmit = async () => {
    dispatch({ type: 'SUBMIT_START' });

    const nhsNumber = formData.patient.nhsNumber.replace(/\s|-/g, '');
    const timestampHex = Math.floor(Date.now() / 1000).toString(16);
    const payload = `${nhsNumber}|${formData.patient.age}|${state.symptomBitmask}|${timestampHex}`;

    const MAX_RETRIES = 3;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const response = await fetch(API_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: payload,
        });

        if (response.ok) {
          try { localStorage.removeItem(BITMASK_STORAGE_KEY); } catch {}
          dispatch({ type: 'SUBMIT_SUCCESS' });
          return;
        }

        if (response.status === 429 && attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 1000));
          continue;
        }

        dispatch({
          type: 'SUBMIT_ERROR',
          message: `Server responded with status ${response.status}.`,
        });
        return;
      } catch {
        dispatch({
          type: 'SUBMIT_ERROR',
          message: 'Network error. Please check your connection and try again.',
        });
        return;
      }
    }

    dispatch({
      type: 'SUBMIT_ERROR',
      message: 'Too many requests. Please try again later.',
    });
  };

  const isStepValid = (): boolean => {
    switch (currentStep) {
      case 1:
        return isStep1Valid(formData.patient);
      case 2:
        return effectiveSymptoms.length > 0;
      case 3:
        return !state.submitting && !state.submitted;
      default:
        return false;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <ProgressIndicator currentStep={currentStep} totalSteps={totalSteps} />

      <div className="mt-6">
        {currentStep === 1 && (
          <div>
            <h2 className="text-xl font-semibold mb-4">Patient Details</h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  value={formData.patient.name}
                  onChange={(e) => handlePatientChange('name', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter patient name"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-1">
                  Age
                </label>
                <input
                  id="age"
                  type="number"
                  min="1"
                  max="150"
                  value={formData.patient.age}
                  onChange={(e) => handlePatientChange('age', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.age ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter patient age"
                />
                {errors.age && (
                  <p className="mt-1 text-sm text-red-600">{errors.age}</p>
                )}
              </div>

              <div>
                <label htmlFor="nhsNumber" className="block text-sm font-medium text-gray-700 mb-1">
                  NHS Number
                </label>
                <input
                  id="nhsNumber"
                  type="text"
                  inputMode="numeric"
                  value={formData.patient.nhsNumber}
                  onChange={(e) => handlePatientChange('nhsNumber', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.nhsNumber ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter 10-digit NHS number"
                />
                {errors.nhsNumber && (
                  <p className="mt-1 text-sm text-red-600">{errors.nhsNumber}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div>
            <h2 className="text-xl font-semibold mb-4">Select Symptoms</h2>
            {patientAge < 16 && (
              <p className="text-sm text-amber-600 mb-3">
                Some symptoms are not available for patients under 16.
              </p>
            )}
            <div className="space-y-3">
              {availableSymptoms.map((symptom) => {
                const isForced = symptom.id === 'shortness_breath' && chestPainSelected;
                const isChecked = effectiveSymptoms.includes(symptom.id);

                return (
                  <label
                    key={symptom.id}
                    title={
                      isForced
                        ? 'Automatically selected because Chest Pain is checked'
                        : undefined
                    }
                    className={`flex items-center gap-3 p-3 border rounded-md cursor-pointer transition-colors ${
                      isChecked ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                    } ${isForced ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      aria-disabled={isForced || undefined}
                      onChange={() => handleSymptomToggle(symptom.id)}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      aria-label={
                        isForced
                          ? `${symptom.label} — automatically selected because Chest Pain is checked`
                          : symptom.label
                      }
                    />
                    <span className="text-sm font-medium text-gray-700">{symptom.label}</span>
                    <span
                      className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${
                        symptom.urgency === 'high'
                          ? 'bg-red-100 text-red-700'
                          : symptom.urgency === 'medium'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {symptom.urgency}
                    </span>
                    {isForced && (
                      <span className="text-xs text-gray-500 italic">Auto-selected</span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div>
            <h2 className="text-xl font-semibold mb-4">Review & Submit</h2>

            {state.submitted ? (
              <div className="p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-green-800 font-medium">Triage submitted successfully.</p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-md">
                    <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Patient</h3>
                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <dt className="text-gray-500">Name</dt>
                      <dd className="text-gray-900">{formData.patient.name}</dd>
                      <dt className="text-gray-500">Age</dt>
                      <dd className="text-gray-900">{formData.patient.age}</dd>
                      <dt className="text-gray-500">NHS Number</dt>
                      <dd className="text-gray-900">{formData.patient.nhsNumber}</dd>
                    </dl>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-md">
                    <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Symptoms</h3>
                    <ul className="list-disc list-inside text-sm text-gray-900 space-y-1">
                      {formData.symptoms.map((id) => {
                        const symptom = SYMPTOMS.find((s) => s.id === id);
                        return symptom ? <li key={id}>{symptom.label}</li> : null;
                      })}
                    </ul>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-md">
                    <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Payload Preview</h3>
                    <p className="text-sm font-mono text-gray-700">
                      Bitmask: {state.symptomBitmask}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Format: NHS_NUMBER|AGE|BITMASK|TIMESTAMP_HEX
                    </p>
                  </div>
                </div>

                {state.submitError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-700">{state.submitError}</p>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="mt-8 flex justify-between">
        <button
          onClick={handleBack}
          disabled={currentStep === 1 || state.submitting || state.submitted}
          className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Back
        </button>

        {currentStep < totalSteps ? (
          <button
            onClick={handleNext}
            disabled={!isStepValid()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={!isStepValid()}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {state.submitting ? 'Sending...' : 'Submit'}
          </button>
        )}
      </div>
    </div>
  );
}
