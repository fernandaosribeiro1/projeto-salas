import { useState, useMemo, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ROOMS, hasTimeConflict, isEventRoom, evaluateLeadTime,
  MIN_LEAD_TIME_MINUTES, isOutsideReceptionHours, canRequestExtraChairs,
} from "@/data/rooms";
import { useBookings } from "@/context/BookingContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft, AlertTriangle, CheckCircle2, Trash2, Video, Paperclip, X, BellRing, Info,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import AccessReleaseRequest from "@/components/AccessReleaseRequest";
import ExtraChairsRequest from "@/components/ExtraChairsRequest";

export default function EditBookingForm() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { bookings, updateBooking, deleteBooking } = useBookings();
  const booking = bookings.find((b) => b.id === bookingId);

  const [responsible, setResponsible] = useState("");
  const [participants, setParticipants] = useState("");
  const [guests, setGuests] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isInternal, setIsInternal] = useState(true);
  const [isExternal, setIsExternal] = useState(false);
  const [isHybrid, setIsHybrid] = useState(false);
  const [vcLink, setVcLink] = useState("");
  const [vcId, setVcId] = useState("");
  const [notes, setNotes] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (booking) {
      setResponsible(booking.responsible);
      setParticipants(String(booking.participants));
      setGuests(booking.guests.join(", "));
      setDate(booking.date);
      setStartTime(booking.startTime);
      setEndTime(booking.endTime);
      setIsInternal(booking.meetingType === "internal");
      setIsExternal(booking.meetingType === "external");
      setIsHybrid(booking.isHybrid);
      setVcLink(booking.vcLink || "");
      setVcId(booking.vcId || "");
      setNotes(booking.notes || "");
      setExistingAttachments(booking.attachments || []);
    }
  }, [booking]);

  const durationMinutes = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    return (eh * 60 + em) - (sh * 60 + sm);
  }, [startTime, endTime]);

  if (!booking) {
    return (
      <div className="max-w-[1400px] mx-auto px-6 py-12 text-center">
        <h2 className="text-xl font-semibold mb-2">Reserva não encontrada</h2>
        <Button variant="outline" asChild>
          <Link to="/"><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Link>
        </Button>
      </div>
    );
  }

  const room = ROOMS.find((r) => r.id === booking.roomId)!;
  const participantCount = parseInt(participants) || 0;
  const eventRoom = isEventRoom(room.id);
  const leadTimeStatus = useMemo(() => evaluateLeadTime(date, startTime), [date, startTime]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!responsible.trim()) newErrors.responsible = "Informe o responsável";
    if (!participants || participantCount <= 0) newErrors.participants = "Informe o número de participantes";
    // Salas 21 e 42 comportam eventos: não bloquear por capacidade.
    if (!eventRoom && participantCount > room.capacity) {
      newErrors.participants = `Capacidade máxima: ${room.capacity} pessoas`;
    }
    if (durationMinutes <= 0) newErrors.endTime = "Horário inválido";
    if (isHybrid && !vcLink.trim()) newErrors.vcLink = "Link de VC obrigatório para reuniões híbridas";

    if (leadTimeStatus === "past") {
      newErrors.startTime = "O horário informado já passou.";
    } else if (leadTimeStatus === "too-late") {
      newErrors.startTime = `Em cima da hora: o tempo limite (${MIN_LEAD_TIME_MINUTES} min de antecedência) foi excedido. A alteração não pode ser processada.`;
    }

    const conflict = hasTimeConflict(room.id, date, startTime, endTime, bookings, booking.id);
    if (conflict) newErrors.startTime = `Conflito com reserva de ${conflict.responsible} (${conflict.startTime}-${conflict.endTime})`;

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    // Upload novos anexos
    const uploadedNames: string[] = [];
    const failedUploads: string[] = [];
    for (const file of attachments) {
      const safeName = file.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${room.id}/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage
        .from("booking-attachments")
        .upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (!error) {
        uploadedNames.push(path);
      } else {
        console.error("Upload falhou:", file.name, error);
        failedUploads.push(file.name);
      }
    }
    if (failedUploads.length > 0) {
      alert(
        `Não foi possível enviar os seguintes anexos:\n- ${failedUploads.join("\n- ")}\n\nAs alterações serão salvas sem eles.`
      );
    }

    await updateBooking(booking.id, {
      responsible: responsible.trim(),
      participants: participantCount,
      guests: guests.split(",").map((g) => g.trim()).filter(Boolean),
      date,
      startTime,
      endTime,
      meetingType: isExternal ? "external" : "internal",
      isHybrid,
      vcLink: vcLink.trim() || undefined,
      vcId: vcId.trim() || undefined,
      attachments: [...existingAttachments, ...uploadedNames],
      notes: notes.trim() || undefined,
    });

    setSaved(true);
    setTimeout(() => navigate(`/sala/${room.id}`), 1500);
  };

  const handleDelete = async () => {
    await deleteBooking(booking.id);
    navigate(`/sala/${room.id}`);
  };

  if (saved) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-success" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Reserva atualizada!</h2>
        <p className="text-xs text-muted-foreground">Redirecionando...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-6">
      {/* Back + Breadcrumb */}
      <div className="flex items-center gap-3 mb-4">
        <Button variant="outline" size="sm" className="gap-1.5 h-8" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Button>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">Salas</Link>
          <span>/</span>
          <Link to={`/sala/${room.id}`} className="hover:text-foreground transition-colors">{room.name}</Link>
          <span>/</span>
          <span className="text-foreground font-medium">Editar Reserva</span>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Editar Reserva</h1>
          <p className="text-sm text-muted-foreground">{room.name} • {room.capacity} pessoas</p>
        </div>
        <Button variant="outline" className="text-destructive hover:bg-destructive/5 gap-1" onClick={() => setShowDeleteConfirm(true)}>
          <Trash2 className="w-4 h-4" /> Excluir
        </Button>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <div>
          <Label htmlFor="responsible">Responsável *</Label>
          <Input id="responsible" value={responsible} onChange={(e) => setResponsible(e.target.value)} className={errors.responsible ? "border-destructive" : ""} />
          {errors.responsible && <p className="text-xs text-destructive mt-1">{errors.responsible}</p>}
        </div>

        <div>
          <Label htmlFor="participants">Nº de Participantes *</Label>
          <Input id="participants" type="number" min={1} value={participants} onChange={(e) => setParticipants(e.target.value)} className={errors.participants ? "border-destructive" : ""} />
          {errors.participants && <p className="text-xs text-destructive mt-1">{errors.participants}</p>}
        </div>

        <div>
          <Label htmlFor="guests">Convidados</Label>
          <Input id="guests" value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="Nomes separados por vírgula" />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label htmlFor="date">Data *</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="startTime">Início *</Label>
            <Input id="startTime" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={errors.startTime ? "border-destructive" : ""} />
            {errors.startTime && <p className="text-xs text-destructive mt-1">{errors.startTime}</p>}
          </div>
          <div>
            <Label htmlFor="endTime">Término *</Label>
            <Input id="endTime" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={errors.endTime ? "border-destructive" : ""} />
            {errors.endTime && <p className="text-xs text-destructive mt-1">{errors.endTime}</p>}
          </div>
        </div>

        {leadTimeStatus === "too-late" && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-md p-3 flex items-start gap-2 text-sm">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-destructive">Sua reunião está próxima</p>
              <p className="text-xs text-muted-foreground">
                Lembre: reserva próxima do início. É necessário pelo menos {MIN_LEAD_TIME_MINUTES} minutos de antecedência.
                A alteração não pode ser processada.
              </p>
            </div>
          </div>
        )}

        {leadTimeStatus === "near" && (
          <div className="bg-warning-bg border border-warning/30 rounded-md p-3 flex items-start gap-2 text-sm">
            <BellRing className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">Sua reunião está próxima</p>
              <p className="text-xs text-muted-foreground">Lembre: reserva próxima do início.</p>
            </div>
          </div>
        )}

        {canRequestExtraChairs(room.id) && participantCount > room.capacity && (
          <ExtraChairsRequest
            roomName={room.name}
            date={date}
            startTime={startTime}
            endTime={endTime}
            participants={participantCount}
            capacity={room.capacity}
            responsible={responsible}
          />
        )}

        {isOutsideReceptionHours(startTime) && (
          <AccessReleaseRequest
            date={date}
            startTime={startTime}
            endTime={endTime}
            roomName={room.name}
            responsible={responsible}
            floor={room.floor}
          />
        )}

        <div className="space-y-3">
          <Label>Tipo de Reunião</Label>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={isInternal} onCheckedChange={(checked) => {
                setIsInternal(!!checked);
                if (checked) setIsExternal(false);
              }} />
              Reunião Interna
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={isExternal} onCheckedChange={(checked) => {
                setIsExternal(!!checked);
                if (checked) setIsInternal(false);
              }} />
              Reunião Externa (com clientes / fornecedores)
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={isHybrid} onCheckedChange={(checked) => setIsHybrid(!!checked)} />
              Híbrida / Remota (videoconferência)
            </label>
          </div>
        </div>

        {isHybrid && (
          <div className="bg-accent/50 rounded-md p-4 space-y-3 border border-accent-foreground/10">
            <p className="text-xs font-medium text-accent-foreground flex items-center gap-1">
              <Video className="w-3.5 h-3.5" /> Dados de Videoconferência
            </p>
            <div>
              <Label htmlFor="vcLink">Link de VC *</Label>
              <Input id="vcLink" value={vcLink} onChange={(e) => setVcLink(e.target.value)} className={errors.vcLink ? "border-destructive" : ""} />
              {errors.vcLink && <p className="text-xs text-destructive mt-1">{errors.vcLink}</p>}
            </div>
            <div>
              <Label htmlFor="vcId">ID da Reunião</Label>
              <Input id="vcId" value={vcId} onChange={(e) => setVcId(e.target.value)} />
            </div>
          </div>
        )}

        {/* Attachments */}
        <div>
          <Label>Anexos</Label>
          <div className="mt-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={(e) => {
                if (e.target.files) setAttachments((prev) => [...prev, ...Array.from(e.target.files!)]);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="hidden"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
            />
            <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => fileInputRef.current?.click()}>
              <Paperclip className="w-3.5 h-3.5" /> Anexar arquivo
            </Button>
          </div>
          {existingAttachments.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {existingAttachments.map((path, i) => {
                const fileName = path.split("/").pop()?.replace(/^\d+-/, "") || path;
                return (
                  <div key={`existing-${i}`} className="flex items-center gap-2 text-sm bg-accent/30 rounded px-2.5 py-1.5">
                    <Paperclip className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span className="truncate flex-1">{fileName}</span>
                    <button type="button" onClick={() => setExistingAttachments((prev) => prev.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {attachments.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {attachments.map((file, i) => (
                <div key={`new-${i}`} className="flex items-center gap-2 text-sm bg-accent/30 rounded px-2.5 py-1.5">
                  <Paperclip className="w-3 h-3 text-muted-foreground shrink-0" />
                  <span className="truncate flex-1">{file.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
                  <button type="button" onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="notes">Observações</Label>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </div>


        <div className="flex items-center gap-3 pt-4 border-t border-border">
          <Button type="submit" className="gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Salvar Alterações
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>Cancelar</Button>
        </div>
      </form>

      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir reserva?</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. A reserva de {booking.responsible} será removida permanentemente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
