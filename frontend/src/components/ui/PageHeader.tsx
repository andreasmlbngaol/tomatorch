import type { ReactNode } from "react";

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  description,
  actions,
  className = "",
}: PageHeaderProps) {
  return (
    <header
      className={`flex flex-col gap-6 pb-10 pt-10 md:pt-14 lg:flex-row lg:items-end lg:justify-between ${className}`}
    >
      <div className="max-w-3xl">
        <h1 className="display-page text-balance">{title}</h1>
        {description ? <p className="body-lead mt-5 max-w-2xl">{description}</p> : null}
      </div>

      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}
