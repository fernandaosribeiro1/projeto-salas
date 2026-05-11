import { Booking, Room } from "@/data/rooms";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Users, Clock, Video, FileText, MessageSquare, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface BookingDetailModalProps {
  booking: Booking;
  room: Room;
  open: boolean;
  onClose: () => void;
}

export default function BookingDetailModal({ booking, room, open, onClose }: BookingDetailModalProps) {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            {booking.startTime} — {booking.endTime}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Responsible */}
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Responsável</p>
            <p className="text-sm font-medium">{booking.responsible}</p>
          </div>

          {/* Type & Participants */}
          <div className="flex items-center gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Tipo</p>
              <Badge variant="outline" className="text-xs">
                {booking.meetingType === "internal" ? "Interna" : "Externa"}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Participantes</p>
              <div className="flex items-center gap-1 text-sm">
                <Users className="w-3.5 h-3.5 text-muted-foreground" />
                {booking.participants}
                {booking.participants > room.capacity && (
                  <span className="text-status-conflict text-xs ml-1">⚠ Excede capacidade</span>
                )}
              </div>
            </div>
          </div>

          {/* Guests */}
          {booking.guests.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Convidados</p>
              <p className="text-sm">{booking.guests.join(", ")}</p>
            </div>
          )}

          {/* VC info */}
          {booking.vcLink && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5 flex items-center gap-1">
                <Video className="w-3 h-3" /> Link de Videoconferência
              </p>
              <a
                href={booking.vcLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                Entrar na reunião <ExternalLink className="w-3 h-3" />
              </a>
              {booking.vcId && (
                <p className="text-xs text-muted-foreground mt-0.5">ID: {booking.vcId}</p>
              )}
            </div>
          )}

          {/* Attachments */}
          {booking.attachments && booking.attachments.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5 flex items-center gap-1">
                <FileText className="w-3 h-3" /> Anexos
              </p>
              <div className="space-y-1">
                {booking.attachments.map((path, i) => {
                  const fileName = path.split("/").pop() || path;
                  const { data } = supabase.storage.from("booking-attachments").getPublicUrl(path);
                  return (
                    <a
                      key={i}
                      href={data.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-sm bg-accent/30 rounded px-2 py-1 hover:bg-accent/50 transition-colors"
                    >
                      <FileText className="w-3 h-3 text-muted-foreground" />
                      <span className="truncate text-primary">{fileName.replace(/^\d+-/, "")}</span>
                      <ExternalLink className="w-3 h-3 text-muted-foreground ml-auto shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Notes */}
          {booking.notes && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5 flex items-center gap-1">
                <MessageSquare className="w-3 h-3" /> Observações
              </p>
              <p className="text-sm">{booking.notes}</p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" size="sm" onClick={onClose}>
              Fechar
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onClose();
                navigate(`/editar/${booking.id}`);
              }}
            >
              Editar Reserva
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
