import { useState, useMemo } from "react";
import { ROOMS } from "@/data/rooms";
import RoomCard from "@/components/RoomCard";
import RoomFilters from "@/components/RoomFilters";
import { CalendarPlus } from "lucide-react";

export interface Filters {
  floor: number | null;
  minCapacity: number;
  hasVC: boolean;
}

export default function RoomCatalog() {
  const [filters, setFilters] = useState<Filters>({
    floor: null,
    minCapacity: 0,
    hasVC: false,
  });

  const filteredRooms = useMemo(() => {
    return ROOMS.filter((room) => {
      if (filters.floor && room.floor !== filters.floor) return false;
      if (filters.minCapacity && room.capacity < filters.minCapacity) return false;
      if (filters.hasVC && !room.hasVideoConference) return false;
      return true;
    });
  }, [filters]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Salas disponíveis</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Selecione uma sala para ver detalhes e criar uma reserva
        </p>
      </div>

      <RoomFilters filters={filters} onChange={setFilters} />

      {filteredRooms.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <CalendarPlus className="w-7 h-7 text-muted-foreground" />
          </div>
          <h3 className="font-medium text-foreground mb-1">Nenhuma sala encontrada</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Ajuste os filtros para encontrar salas disponíveis.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredRooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  );
}