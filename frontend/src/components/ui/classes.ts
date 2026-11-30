export type ButtonVariant =
  | "primary"
  | "tonal"
  | "outline"
  | "text"
  | "danger"
  | "onContainer"
  | "inverse";
export type ButtonSize = "sm" | "md" | "lg";

const buttonBase =
  "m3-focus inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition-all duration-300 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  tonal: "bg-surface-highest text-on-surface hover:opacity-90",
  outline: "border border-outline text-on-surface hover:bg-surface-high",
  text: "text-primary hover:bg-primary/10",
  danger: "bg-error-container text-error hover:opacity-90",
  onContainer:
    "border border-on-primary-container/40 text-on-primary-container hover:bg-on-primary-container/10",
  inverse: "bg-on-primary-container text-primary-container hover:opacity-90",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-sm",
  lg: "h-14 px-7 text-base",
};

export function buttonClass(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className = "",
) {
  return `${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`;
}

export type ChipTone =
  | "outline"
  | "tonal"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "error";

const chipTones: Record<ChipTone, string> = {
  outline: "border border-outline text-on-surface-variant",
  tonal: "bg-surface-high text-on-surface",
  primary: "bg-primary-container text-on-primary-container",
  secondary: "bg-secondary-container text-on-secondary-container",
  success: "bg-success-container text-success",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-error-container text-error",
};

export function chipClass(tone: ChipTone = "outline", className = "") {
  return `m3-focus inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium ${chipTones[tone]} ${className}`;
}
