import clsx from "clsx";

// Card Components
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, className, ...props }) => (
  <div
    {...props}
    className={clsx("bg-white rounded-2xl shadow p-4", className)}
  >
    {children}
  </div>
);
  
export const CardHeader: React.FC<CardProps> = ({ children, className, ...props }) => (
  <div
    {...props}
    className={clsx("mb-2 font-semibold text-gray-800", className)}
  >
    {children}
  </div>
);
  // export const CardHeader: React.FC<React.PropsWithChildren> = ({ children }) => (
  //   <div className="mb-2 font-semibold text-gray-800">{children}</div>
  // );
  export const CardTitle: React.FC<CardProps> = ({ children, className, ...props }) => (
  <div
    {...props}
    className={clsx("text-lg font-bold text-gray-900", className)}
  >
    {children}
  </div>
);
  // export const CardTitle: React.FC<React.PropsWithChildren> = ({ children }) => (
  //   <h2 className="text-lg font-bold text-gray-900">{children}</h2>
  // );
  
  interface CardContentProps extends React.PropsWithChildren {
    className?: string;
  }
  
  export const CardContent: React.FC<CardContentProps> = ({ children, className = "" }) => (
    <div className={`text-sm text-gray-700 ${className}`}>{children}</div>
  );