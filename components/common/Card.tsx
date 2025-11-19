
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '', title }) => {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl shadow-md p-4 sm:p-6 transition-shadow duration-300 hover:shadow-lg ${className}`}>
      {title && <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-4">{title}</h3>}
      {children}
    </div>
  );
};

export default Card;
