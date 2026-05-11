import { useParams, Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ROOMS, Booking } from "@/data/rooms";
import { useBookings } from "@/context/BookingContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, CalendarPlus, Video, Coffee, Phone, Users, Tv,
  ChevronLeft, ChevronRight
} from "lucide-react";
import BookingDetailModal from "@/components/BookingDetailModal";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export default function RoomDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { bookings } = useBookings();
  const room = ROOMS.find((r) => r.id === id);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDayForPanel, setSelectedDayForPanel] = useState(new Date());
  const [view, setView] = useState<"month" | "week">("month");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  if (!room) {
    return (
      <div className="max-w-[1400px] mx-auto px-6 py-12 text-center">
        <h2 className="text-xl font-semibold mb-2">Sala não encontrada</h2>
        <p className="text-muted-foreground mb-4">A sala solicitada não existe no sistema.</p>
        <Button variant="outline" asChild>
          <Link to="/"><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Link>
        </Button>
      </div>
    );
  }

  // Month view helpers
  const monthStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  const monthEnd = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(calendarStart.getDate() - ((calendarStart.getDay() + 6) % 7));
  const monthWeeks: Date[][] = [];
  const cursor = new Date(calendarStart);
  while (cursor <= monthEnd || monthWeeks.length < 5) {
    const week: Date[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    monthWeeks.push(week);
    if (cursor > monthEnd && monthWeeks.length >= 4) break;
  }

  // Week view helpers
  const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const HOURS = Array.from({ length: 24 }, (_, i) => i);
  const weekStart = new Date(selectedDate);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
  const weekDays = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  // Side panel data
  const panelDateStr = selectedDayForPanel.toISOString().split("T")[0];
  const panelBookings = bookings
    .filter((b) => b.roomId === room.id && b.date === panelDateStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const navigateDate = (delta: number) => {
    const d = new Date(selectedDate);
    if (view === "month") {
      d.setMonth(d.getMonth() + delta);
    } else {
      d.setDate(d.getDate() + delta * 7);
    }
    setSelectedDate(d);
  };

  const goToToday = () => {
    const today = new Date();
    setSelectedDate(today);
    setSelectedDayForPanel(today);
  };

  const formatHeader = () => {
    if (view === "month") {
      return `${MONTH_NAMES[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
    }
    return selectedDate.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  };

  const getBookingColor = (b: Booking) => {
    if (b.meetingType === "external") return "bg-amber-100 border-amber-500 dark:bg-amber-900/30 dark:border-amber-600";
    return "bg-primary/10 border-primary";
  };

  const getDuration = (b: Booking) => {
    const [sh, sm] = b.startTime.split(":").map(Number);
    const [eh, em] = b.endTime.split(":").map(Number);
    const mins = (eh * 60 + em) - (sh * 60 + sm);
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h${m}min` : `${h} hora${h > 1 ? "s" : ""}`;
  };

  const handleDayClick = (d: Date) => {
    setSelectedDayForPanel(d);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6">
      {/* Breadcrumb + Back */}
      <div className="flex items-center gap-3 mb-4">
        <Button variant="outline" size="sm" className="gap-1.5 h-8" onClick={() => navigate("/")}>
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Button>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">Salas</Link>
          <span>/</span>
          <span className="text-foreground font-medium">{room.name}</span>
        </div>
      </div>

      {/* Room info */}
      <div className="fluent-card p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground mb-1">{room.name}</h1>
            <p className="text-sm text-muted-foreground">{room.floor}º Andar</p>
          </div>
          <Button onClick={() => navigate(`/reservar/${room.id}`)} className="gap-1.5">
            <CalendarPlus className="w-4 h-4" />
            Nova Reserva
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-1.5 text-sm text-foreground">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span>{room.capacity} pessoas</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {room.hasVideoConference && (
              <span className="inline-flex items-center gap-1 text-xs bg-accent text-accent-foreground px-2 py-1 rounded">
                <Video className="w-3 h-3" /> Videoconferência
              </span>
            )}
            {room.hasTV && (
              <span className="inline-flex items-center gap-1 text-xs bg-accent text-accent-foreground px-2 py-1 rounded">
                <Tv className="w-3 h-3" /> TV
              </span>
            )}
            {room.hasCoffeeMachine && (
              <span className="inline-flex items-center gap-1 text-xs bg-accent text-accent-foreground px-2 py-1 rounded">
                <Coffee className="w-3 h-3" /> Cafeteira
              </span>
            )}
            {room.hasPhone && (
              <span className="inline-flex items-center gap-1 text-xs bg-accent text-accent-foreground px-2 py-1 rounded">
                <Phone className="w-3 h-3" /> Telefone
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-primary/20 border border-primary" /> Interna
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-amber-100 border border-amber-500" /> Externa
        </span>
      </div>

      {/* Navigation bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDate(-1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={goToToday}>
            Hoje
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDate(1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium text-foreground ml-2 capitalize">{formatHeader()}</span>
        </div>
        <div className="flex items-center gap-1 bg-muted rounded p-0.5">
          {(["month", "week"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                view === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v === "month" ? "Mês" : "Semana"}
            </button>
          ))}
        </div>
      </div>

      {/* Main content: Calendar + Side panel */}
      <div className="flex gap-6">
        {/* Calendar */}
        <div className="flex-1 min-w-0">
          {/* MONTH VIEW */}
          {view === "month" && (
            <div className="fluent-card overflow-hidden">
              <div className="grid grid-cols-7 border-b border-border">
                {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
                  <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground border-l border-border first:border-l-0">
                    {d}
                  </div>
                ))}
              </div>
              {monthWeeks.map((week, wi) => (
                <div key={wi} className="grid grid-cols-7 border-b border-border last:border-0">
                  {week.map((d) => {
                    const ds = d.toISOString().split("T")[0];
                    const isCurrentMonth = d.getMonth() === selectedDate.getMonth();
                    const isToday = d.toDateString() === new Date().toDateString();
                    const isSelected = d.toDateString() === selectedDayForPanel.toDateString();
                    const dayB = bookings
                      .filter((b) => b.roomId === room.id && b.date === ds)
                      .sort((a, b) => a.startTime.localeCompare(b.startTime));

                    return (
                      <div
                        key={ds}
                        onClick={() => handleDayClick(d)}
                        className={`border-l border-border first:border-l-0 min-h-[90px] p-1.5 cursor-pointer transition-colors ${
                          !isCurrentMonth ? "bg-muted/20" : ""
                        } ${isSelected ? "bg-primary/5 ring-1 ring-inset ring-primary/30" : "hover:bg-accent/30"}`}
                      >
                        <div className={`text-sm mb-1 text-right ${
                          isToday
                            ? "font-bold text-primary"
                            : isCurrentMonth
                              ? "text-foreground"
                              : "text-muted-foreground/50"
                        }`}>
                          {isToday ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                              {d.getDate()}
                            </span>
                          ) : (
                            d.getDate()
                          )}
                        </div>
                        <div className="space-y-0.5">
                          {dayB.slice(0, 3).map((b) => (
                            <button
                              key={b.id}
                              onClick={(e) => { e.stopPropagation(); setSelectedBooking(b); }}
                              className={`w-full text-left border-l-2 rounded-r px-1 py-0.5 text-[11px] leading-tight truncate cursor-pointer hover:opacity-80 transition-colors ${getBookingColor(b)}`}
                            >
                              <span className="font-semibold">{b.startTime}</span>{" "}
                              <span>{b.responsible.split(" ")[0]}</span>
                            </button>
                          ))}
                          {dayB.length > 3 && (
                            <p className="text-[10px] text-muted-foreground pl-1">+{dayB.length - 3} mais</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {/* WEEK VIEW */}
          {view === "week" && (
            <div className="fluent-card overflow-auto">
              <div className="min-w-[700px]">
                <div className="flex border-b border-border">
                  <div className="w-16 shrink-0" />
                  {weekDays.map((d) => {
                    const isToday = d.toDateString() === new Date().toDateString();
                    return (
                      <div
                        key={d.toISOString()}
                        className={`flex-1 py-2 px-2 text-center text-xs font-medium border-l border-border ${
                          isToday ? "bg-primary/5 text-primary" : "text-muted-foreground"
                        }`}
                      >
                        <div>{DAYS[d.getDay()]}</div>
                        <div className={`text-lg ${isToday ? "font-bold" : ""}`}>{d.getDate()}</div>
                      </div>
                    );
                  })}
                </div>
                {HOURS.map((hour) => (
                  <div key={hour} className="flex border-b border-border last:border-0">
                    <div className="w-16 shrink-0 py-2 px-3 text-xs text-muted-foreground border-r border-border bg-muted/30">
                      {String(hour).padStart(2, "0")}:00
                    </div>
                    {weekDays.map((d) => {
                      const ds = d.toISOString().split("T")[0];
                      const hourBookings = bookings.filter((b) => {
                        if (b.roomId !== room.id || b.date !== ds) return false;
                        const [sh] = b.startTime.split(":").map(Number);
                        return sh === hour;
                      });
                      return (
                        <div key={ds} className="flex-1 border-l border-border min-h-[48px] py-1 px-1">
                          {hourBookings.map((b) => (
                            <button
                              key={b.id}
                              onClick={() => setSelectedBooking(b)}
                              className={`w-full text-left border-l-2 rounded-r px-1.5 py-0.5 mb-0.5 hover:opacity-80 transition-colors text-[11px] cursor-pointer ${getBookingColor(b)}`}
                            >
                              <span className="font-medium">{b.startTime}</span>
                              <span className="text-muted-foreground ml-1 truncate">{b.responsible.split(" ")[0]}</span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Side panel — Daily summary */}
        <div className="w-72 shrink-0 hidden lg:block">
          <div className="fluent-card p-4 sticky top-6">
            <h3 className="text-sm font-semibold text-foreground mb-1">
              Resumo do dia
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              {selectedDayForPanel.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>

            {panelBookings.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground">Nenhuma reunião agendada</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 gap-1.5 text-xs"
                  onClick={() => navigate(`/reservar/${room.id}`)}
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Criar reserva
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {panelBookings.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBooking(b)}
                    className={`w-full text-left border-l-2 rounded-r p-2.5 hover:opacity-80 transition-colors cursor-pointer ${getBookingColor(b)}`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-sm font-semibold text-foreground">{b.startTime} — {b.endTime}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      Duração: {getDuration(b)}
                    </p>
                    <p className="text-sm font-medium text-foreground">{b.responsible}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[10px] h-4">
                        {b.meetingType === "internal" ? "Interna" : "Externa"}
                      </Badge>
                      {b.isHybrid && (
                        <Badge variant="outline" className="text-[10px] h-4">Híbrida</Badge>
                      )}
                    </div>
                  </button>
                ))}
                <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
                  {panelBookings.length === 1
                    ? "1 reunião agendada"
                    : `${panelBookings.length} reuniões agendadas`}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          room={room}
          open={!!selectedBooking}
          onClose={() => setSelectedBooking(null)}
        />
      )}
    </div>
  );
}
