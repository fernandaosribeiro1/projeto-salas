import { Room } from "@/data/rooms";
import { Link } from "react-router-dom";
import { Video, Coffee, Phone, Users, ArrowRight, Tv } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RoomCardProps {
  room: Room;
}

export default function RoomCard({ room }: RoomCardProps) {
  return (
    <Link
      to={`/sala/${room.id}`}
      className="fluent-card p-4 flex flex-col gap-3 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-md"
      aria-label={`${room.name} — ${room.floor}º Andar`}
    >
      <div>
        <h3 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors">{room.name}</h3>
        <p className="text-xs text-muted-foreground">{room.floor}º Andar</p>
      </div>

      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Users className="w-4 h-4" />
        <span>{room.capacity} pessoas</span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {room.hasVideoConference && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-accent text-accent-foreground">
                <Video className="w-3.5 h-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent>Videoconferência</TooltipContent>
          </Tooltip>
        )}
        {room.hasTV && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-accent text-accent-foreground">
                <Tv className="w-3.5 h-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent>TV</TooltipContent>
          </Tooltip>
        )}
        {room.hasCoffeeMachine && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-accent text-accent-foreground">
                <Coffee className="w-3.5 h-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent>Cafeteira</TooltipContent>
          </Tooltip>
        )}
        {room.hasPhone && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-accent text-accent-foreground">
                <Phone className="w-3.5 h-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent>Telefone</TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="flex items-center justify-end text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity mt-auto">
        Ver detalhes <ArrowRight className="w-3 h-3 ml-1" />
      </div>
    </Link>
  );
}
