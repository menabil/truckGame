import React from "react";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "max-w-3xl",
  md: "max-w-5xl",
  lg: "max-w-7xl",
};

export const Container = ({ children, className = "", size = "lg", ...props }) => {
  return (
    <div
      className={cn("mx-auto px-4 sm:px-6 lg:px-8", sizes[size] ?? sizes.lg, className)}
      {...props}
    >
      {children}
    </div>
  );
};
