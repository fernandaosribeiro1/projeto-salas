import { Link, useLocation } from "react-router-dom";
import { CalendarDays, LayoutGrid } from "lucide-react";
import HelpButton from "@/components/HelpButton";
import ThemeToggle from "@/components/ThemeToggle";

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-primary text-primary-foreground h-12 flex items-center px-6 gap-4 shrink-0">
        <div className="flex items-center gap-2 font-semibold text-sm tracking-wide">
          <CalendarDays className="w-5 h-5" />
          <span>Reserva de Salas</span>
          <span className="opacity-60 font-normal">— Kinea</span>
        </div>
        <nav className="ml-8 flex items-center gap-1">
          <NavItem to="/" label="Salas" icon={<LayoutGrid className="w-4 h-4" />} active={location.pathname === "/"} />
        </nav>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <main className="flex-1 overflow-auto">
        {children}
      </main>
      <HelpButton />
    </div>
  );
}

function NavItem({ to, label, icon, active }: { to: string; label: string; icon: React.ReactNode; active: boolean }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-sm transition-colors ${
        active ? "bg-primary-foreground/20 font-medium" : "opacity-70 hover:opacity-100 hover:bg-primary-foreground/10"
      }`}
    >
      {icon}
      {label}
    </Link>
  );
}
