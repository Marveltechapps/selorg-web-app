import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:brightness-105 disabled:bg-[#f0f0ea] disabled:text-[#9a9c93]",
  secondary:
    "bg-accent-tint text-accent-dark border border-accent hover:bg-accent/10",
  outline:
    "border border-line text-ink hover:border-accent hover:text-accent-dark",
  ghost: "text-ink hover:bg-black/5",
  danger: "border border-line text-warn hover:bg-warn/5",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] rounded-[10px]",
  md: "h-[52px] px-5 text-[15px] rounded-[13px]",
  lg: "h-14 px-6 text-base rounded-2xl",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-extrabold transition-all duration-150 disabled:cursor-not-allowed",
          "active:scale-[0.99]",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
