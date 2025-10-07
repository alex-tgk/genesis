interface DisplayProps {
  value: string;
  history: string;
}

const Display = ({ value, history }: DisplayProps) => {
  return (
    <div className="bg-base-200 rounded-lg p-4 mb-2">
      {history && (
        <div className="text-right text-sm text-base-content/60 mb-1 h-6">
          {history}
        </div>
      )}
      <div className="text-right text-4xl font-bold text-base-content break-all">
        {value}
      </div>
    </div>
  );
};

export default Display;
