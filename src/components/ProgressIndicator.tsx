interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

const STEP_LABELS = ['Patient Details', 'Symptoms', 'Review'];

export default function ProgressIndicator({
  currentStep,
  totalSteps,
}: ProgressIndicatorProps) {
  return (
    <div className="flex items-center justify-between">
      {STEP_LABELS.map((label, index) => {
        const stepNumber = index + 1;
        const isActive = stepNumber === currentStep;
        const isCompleted = stepNumber < currentStep;

        return (
          <div key={label} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                  ${isCompleted ? 'bg-green-600 text-white' : ''}
                  ${isActive ? 'bg-blue-600 text-white' : ''}
                  ${!isActive && !isCompleted ? 'bg-gray-200 text-gray-600' : ''}
                `}
              >
                {isCompleted ? '✓' : stepNumber}
              </div>
              <span
                className={`mt-1 text-xs ${isActive ? 'text-blue-600 font-medium' : 'text-gray-500'}`}
              >
                {label}
              </span>
            </div>

            {index < totalSteps - 1 && (
              <div
                className={`w-16 h-0.5 mx-2 ${isCompleted ? 'bg-green-600' : 'bg-gray-200'}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
