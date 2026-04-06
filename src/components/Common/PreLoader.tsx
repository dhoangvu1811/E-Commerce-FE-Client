import React from "react";

interface PreLoaderProps {
  fullScreen?: boolean;
  className?: string;
}

const PreLoader = ({ fullScreen = true, className = "" }: PreLoaderProps) => {
  const wrapperClass = fullScreen
    ? "fixed left-0 top-0 z-999999 h-screen w-screen bg-white"
    : "w-full py-12";

  return (
    <div
      className={`${wrapperClass} ${className} flex items-center justify-center`}
      aria-busy='true'
      aria-live='polite'
    >
      <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-blue border-t-transparent"></div>
    </div>
  );
};

export default PreLoader;
