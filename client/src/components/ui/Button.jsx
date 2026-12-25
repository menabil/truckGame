import React from "react";
import { cn } from "@/lib/utils";

export const buttonStyles =
  "inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 active:scale-95";

export const Button = ({ children, className = "", type = "button", ...props }) => {
  return (
    <button type={type} className={cn(buttonStyles, className)} {...props}>
      {children}
    </button>
  );
};
