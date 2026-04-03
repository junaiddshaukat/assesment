# Docwise Technical Assessment: The "Legacy Bridge" Triage System

## Overview
Welcome to the Docwise engineering assessment. We are currently migrating a legacy clinical triage system to a modern React stack. However, the backend still relies on protocols from the early 2000s.

Your task is to implement a 3-step **Patient Triage Form** in `src/components/TriageForm.tsx` that bridges our modern UI with our "picky" legacy API.

## Core Constraints
1. **Manual State Management**: Do not use `react-hook-form`, `formik`, or `zod`. You must use the `useReducer` hook to manage form state. `useState` is forbidden for the primary form data to ensure we can implement an audit log of state transitions later.
2. **Standard-Free Communication**: Our backend does not accept JSON. You must format the final payload as a **pipe-delimited string** (see Step 3).

---

## The Triage Workflow

### Step 1: Patient Identity & Checksum
Collect Name, Age, and NHS Number.
- **NHS Number Validation**: A 10-digit number is only valid if it passes the **Modulus 11 Checksum**. 
    - Multiply each of the first 9 digits by a weighting factor (10, 9, 8, 7, 6, 5, 4, 3, 2).
    - Sum the results and divide by 11 to get the remainder.
    - Subtract the remainder from 11 to get the check digit. 
    - *Note: If the result is 11, the check digit is 0. If 10, the number is invalid.*
- **Persistence**: If the user moves to Step 2 and comes back, these fields must remain populated via the reducer.

### Step 2: Symptom Dependency & Bitmasking
Fetch symptoms from `src/lib/data.ts`.
- **Age-Gating**: If the patient is **under 16**, the "Alcohol Consumption" symptom must be removed from the list entirely.
- **Clinical Logic**: If "Chest Pain" is selected, "Shortness of Breath" must be automatically checked and **disabled** (the user cannot uncheck it).
- **The Bitmask**: Before proceeding to Step 3, convert the selected symptoms into a **single integer bitmask**. Each symptom in `data.ts` has a `bitIndex`. (e.g., Symptoms at index 0 and 2 = $2^0 + 2^2 = 5$).

### Step 3: Review & Legacy Submission
Display a summary of the data and a "Submit" button.
- **The Payload**: On submission, POST to the endpoint in `src/lib/data.ts`. 
- **Content-Type**: Must be `text/plain`.
- **Format**: `NHS_NUMBER|AGE|SYMPTOM_BITMASK|TIMESTAMP_HEX`
    - `TIMESTAMP_HEX`: The current Unix timestamp (seconds) converted to a **hexadecimal** string.
- **Resilience**: If the API returns a `429 (Too Many Requests)`, implement a basic **exponential backoff** (retry after 1s, then 2s, then 4s). Max 3 retries.

---

## Technical Requirements

1. **Navigation**: Back/Next buttons must work. Changing the Age in Step 1 must immediately re-validate/clear illegal symptoms in Step 2.
2. **Type Safety**: Use the provided types in `src/types/index.ts`. Ensure the bitmask logic and pipe-string generation are strictly typed.
3. **Loading States**: Disable the submit button and show a "Sending..." state during the exponential backoff/API call.

## Bonus Challenges
- [ ] **Partial Persistence**: Persist the `SYMPTOM_BITMASK` to `localStorage` so it survives a refresh, but **do not** persist Name or NHS Number (to comply with fictional GDPR requirements).
- [ ] **A11y**: Ensure the "Disabled" checkboxes in Step 2 are still focusable with an `aria-label` explaining why they are locked.

## Project Structure
```text
src/
├── components/
│   ├── TriageForm.tsx         <-- Your main work
│   └── ProgressIndicator.tsx
├── lib/
│   ├── data.ts                <-- Symptom list & Mock API
│   └── utils.ts               <-- Put your Checksum logic here
└── types/
    └── index.ts
