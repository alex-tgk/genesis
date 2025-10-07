interface ButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'operator' | 'equals';
  className?: string;
}

const Button = ({ onClick, children, variant = 'primary', className = '' }: ButtonProps) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'secondary':
        return 'btn-secondary';
      case 'operator':
        return 'btn-accent';
      case 'equals':
        return 'btn-primary';
      default:
        return 'btn-ghost border border-base-300';
    }
  };

  return (
    <button
      onClick={onClick}
      className={`btn ${getVariantClasses()} text-lg font-semibold h-16 ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;
