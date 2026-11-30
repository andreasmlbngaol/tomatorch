import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { buttonClass } from "../ui/classes";
import { Icon } from "../ui/Icon";

type Theme = "dark" | "light";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { ready: Promise<void> };
};

function persistTheme(theme: Theme) {
  try {
    localStorage.setItem("tomatorch-theme", theme);
  } catch {
    // Storage can be unavailable in private mode.
  }
}

const navItems = [
  { to: "/dashboard", label: "Beranda" },
  { to: "/classification", label: "Klasifikasi" },
  { to: "/history", label: "Riwayat" },
  { to: "/disease", label: "Penyakit" },
];

const mobileItems = [
  { to: "/dashboard", label: "Beranda", icon: "home" },
  { to: "/classification", label: "Klasifikasi", icon: "photo_camera" },
  { to: "/history", label: "Riwayat", icon: "history" },
  { to: "/disease", label: "Penyakit", icon: "eco" },
];

function Topbar() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [pressedTo, setPressedTo] = useState<string | null>(null);
  const [routePath, setRoutePath] = useState(location.pathname);

  if (routePath !== location.pathname) {
    setRoutePath(location.pathname);
    setPressedTo(null);
  }

  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );

  const applyTheme = useCallback((next: Theme, persist: boolean) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    if (persist) persistTheme(next);

    const meta = document.getElementById("theme-color");
    if (meta) {
      meta.setAttribute("content", next === "dark" ? "#101412" : "#f7faf4");
    }

    const icon = document.getElementById("favicon");
    if (icon) {
      icon.setAttribute("href", next === "dark" ? "/favicon-dark.svg" : "/favicon-light.svg");
    }
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const doc = document as ViewTransitionDocument;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || reduceMotion) {
      applyTheme(next, true);
      return;
    }

    const transition = doc.startViewTransition(() => applyTheme(next, true));

    transition.ready
      .then(() => {
        const radius = Math.hypot(window.innerWidth, window.innerHeight);
        const originX = next === "light" ? 0 : window.innerWidth;
        const originY = next === "light" ? 0 : window.innerHeight;
        const origin = `${originX}px ${originY}px`;

        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${origin})`, `circle(${radius}px at ${origin})`],
          },
          {
            duration: 550,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          } as KeyframeAnimationOptions,
        );
      })
      .catch(() => {});
  };

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const handleChange = (event: MediaQueryListEvent) => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem("tomatorch-theme");
      } catch {
        stored = null;
      }

      if (stored) return;
      applyTheme(event.matches ? "dark" : "light", false);
    };

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [applyTheme]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-outline/25 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-6 px-6 md:px-10 lg:px-16">
          <Link
            to="/dashboard"
            className="m3-focus flex shrink-0 items-center gap-3 rounded-2xl"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-primary text-on-primary">
              <Icon name="eco" filled size={22} />
            </span>
            <span className="text-lg font-bold tracking-tight">Tomatorch</span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
            {navItems.map((item, index) => {
              const first = index === 0;
              const last = index === navItems.length - 1;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    setPressedTo(item.to);
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "touch") return;
                    setPressedTo((current) => (current === item.to ? null : current));
                  }}
                  onPointerCancel={() => {
                    setPressedTo((current) => (current === item.to ? null : current));
                  }}
                  className={({ isActive }) => {
                    const active = isActive || pressedTo === item.to;

                    return `m3-focus m3-group-morph flex h-10 items-center px-6 text-sm font-medium ${
                      active
                        ? "rounded-[1.25rem] bg-primary text-on-primary"
                        : `bg-surface-high text-on-surface-variant hover:bg-surface-highest hover:text-on-surface ${
                            first
                              ? "rounded-l-[1rem] rounded-r-[0.5rem]"
                              : last
                                ? "rounded-l-[0.5rem] rounded-r-[1rem]"
                                : "rounded-[0.5rem]"
                          }`
                    }`;
                  }}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
              className="m3-focus m3-icon-morph flex h-10 w-10 items-center justify-center rounded-[1.25rem] text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
            >
              <Icon name={theme === "dark" ? "light_mode" : "dark_mode"} size={22} />
            </button>

            <span className="hidden lg:block">
              <Link to="/classification" className={buttonClass("primary", "sm")}>
                Mulai deteksi
              </Link>
            </span>

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Buka menu"
              className="m3-focus m3-icon-morph flex h-10 w-10 items-center justify-center rounded-[1.25rem] text-on-surface-variant hover:bg-surface-high hover:text-on-surface md:hidden"
            >
              <Icon name="menu" size={26} />
            </button>
          </div>
        </div>
      </header>

      <div
        className={`fixed inset-0 z-50 md:hidden ${open ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${
            open ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setOpen(false)}
        />

        <aside
          className={`absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col rounded-l-[2rem] border-l border-outline/30 bg-surface px-6 py-6 shadow-2xl transition-transform duration-400 ease-[cubic-bezier(.2,.8,.2,1)] ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-primary text-on-primary">
                <Icon name="eco" filled size={22} />
              </span>
              <span className="text-lg font-bold tracking-tight">Tomatorch</span>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup menu"
              className="m3-focus m3-icon-morph flex h-10 w-10 items-center justify-center rounded-[1.25rem] text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
            >
              <Icon name="close" size={24} />
            </button>
          </div>

          <nav className="mt-10 flex flex-col gap-2">
            {mobileItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `m3-focus m3-shape-morph flex items-center gap-4 px-4 py-4 text-base font-medium ${
                    isActive
                      ? "rounded-[1.75rem] bg-primary-container text-on-primary-container"
                      : "rounded-[1.25rem] text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                  }`
                }
              >
                <Icon name={item.icon} size={22} />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Link
            to="/classification"
            onClick={() => setOpen(false)}
            className={`${buttonClass("primary", "lg")} mt-auto w-full`}
          >
            Mulai deteksi
          </Link>
        </aside>
      </div>
    </>
  );
}

export default Topbar;
