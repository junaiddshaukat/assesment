'use client';

import TriageForm from '@/components/TriageForm';

export default function Home() {
  return (
    <main className="max-w-2xl mx-auto py-10 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Patient Triage Form</h1>
        <p className="text-gray-600 mt-2">
          Collect patient information and symptoms for triage assessment
        </p>
      </div>

      <TriageForm />
    </main>
  );
}
