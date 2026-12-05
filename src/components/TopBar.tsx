export type AppView = "home" | "map" | "lesson" | "recite" | "progress";

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export function TopBar({ activeView, onNavigate }: TopBarProps) {
  const navItems: { id: AppView; label: string }[] = [
    { id: "home", label: "Utama" },
    { id: "map", label: "Kandungan" },
    { id: "lesson", label: "Pelajaran" },
    { id: "recite", label: "Bacaan" },
    { id: "progress", label: "Kemajuan" },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#F7F7F4]/95 backdrop-blur-md border-b border-[#E4E6E1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="text-lg font-bold tracking-tight text-[#18221F] hover:text-[#0B6E4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          alNahu · النَّحْو
        </button>

        {/* Zone 2: 4 Concise Single-Line Text Navigation Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "text-[#0B6E4F] font-semibold"
                    : "text-[#4B5853] hover:text-[#18221F]"
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-[#0B6E4F]" />
                )}
              </button>
            );
          })}
        </nav>

      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Navigasi mudah alih"
        className="md:hidden border-t border-[#E4E6E1] px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#0B6E4F] text-white"
                  : "text-[#4B5853] hover:bg-[#ECEEE9]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
