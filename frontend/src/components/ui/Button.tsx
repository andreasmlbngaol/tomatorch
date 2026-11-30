import type { ButtonHTMLAttributes } from "react";
import { Icon } from "./Icon";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./classes";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: string;
  trailingIcon?: string;
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  trailingIcon,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const iconSize = size === "lg" ? 20 : 18;

  return (
    <button type={type} className={buttonClass(variant, size, className)} {...props}>
      {icon ? <Icon name={icon} size={iconSize} /> : null}
      {children}
      {trailingIcon ? <Icon name={trailingIcon} size={iconSize} /> : null}
    </button>
  );
}
