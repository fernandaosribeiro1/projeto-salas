import { useState, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ROOMS, getSuggestedRooms, hasTimeConflict, getNextAvailableSlot, Room,
  isEventRoom, evaluateLeadTime, MIN_LEAD_TIME_MINUTES, isOutsideReceptionHours,
  canRequestExtraChairs,
} from "@/data/rooms";
import { useBookings } from "@/context/BookingContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, AlertTriangle, Users, Video, Clock, CheckCircle2,
  Info, Camera, Mic, Cable, Volume2, Paperclip, X, Tv, Phone, Coffee, BellRing
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  Tooltip, TooltipContent, TooltipTrigger,
} from "@/components/ui/tooltip";
import AccessReleaseRequest from "@/components/AccessReleaseRequest";
import ExtraChairsRequest from "@/components/ExtraChairsRequest";

export default function BookingForm() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { bookings, addBooking } = useBookings();
  const room = ROOMS.find((r) => r.id === roomId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [responsible, setResponsible] = useState("");
  const [participants, setParticipants] = useState("");
  const [guests, setGuests] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [isInternal, setIsInternal] = useState(true);
  const [isExternal, setIsExternal] = useState(false);
  const [isHybrid, setIsHybrid] = useState(false);
  const [vcLink, setVcLink] = useState("");
  const [vcId, setVcId] = useState("");
  const [notes, setNotes] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);

  const [vcChecklist, setVcChecklist] = useState({
    camera: false, microphone: false, adapters: false, audioTest: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCapacityModal, setShowCapacityModal] = useState(false);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [conflictBooking, setConflictBooking] = useState<any>(null);
  const [suggestedSlot, setSuggestedSlot] = useState<{ startTime: string; endTime: string } | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const participantCount = parseInt(participants) || 0;
  const suggestedRooms = useMemo(
    () => room ? getSuggestedRooms(participantCount, isHybrid, room.id) : [],
    [participantCount, isHybrid, room]
  );

  const durationMinutes = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    return (eh * 60 + em) - (sh * 60 + sm);
  }, [startTime, endTime]);

  if (!room) {
    return (
      <div className="max-w-[1400px] mx-auto px-6 py-12 text-center">
        <h2 className="text-xl font-semibold mb-2">Sala não encontrada</h2>
        <Button variant="outline" asChild>
          <Link to="/"><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Link>
        </Button>
      </div>
    );
  }

  const needsVC = isHybrid;
  const showVcChecklist = needsVC;
  const roomLacksVC = needsVC && !room.hasVideoConference;

  const leadTimeStatus = useMemo(
    () => evaluateLeadTime(date, startTime),
    [date, startTime]
  );
  const eventRoom = isEventRoom(room?.id || "");

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!responsible.trim()) newErrors.responsible = "Informe o responsável";
    if (!participants || participantCount <= 0) newErrors.participants = "Informe o número de participantes";
    if (!date) newErrors.date = "Selecione uma data";
    if (!startTime) newErrors.startTime = "Selecione o horário de início";
    if (!endTime) newErrors.endTime = "Selecione o horário de término";
    if (durationMinutes <= 0) newErrors.endTime = "Horário de término deve ser posterior ao início";
    if (needsVC && !vcLink.trim()) newErrors.vcLink = "Reunião híbrida requer link de videoconferência";

    // Bloqueio por prazo curto / horário passado
    if (leadTimeStatus === "past") {
      newErrors.startTime = "O horário informado já passou.";
    } else if (leadTimeStatus === "too-late") {
      newErrors.startTime = `Em cima da hora: o tempo limite (${MIN_LEAD_TIME_MINUTES} min de antecedência) foi excedido. A reserva não pode ser processada.`;
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return false;

    // Capacidade: salas 21 e 42 NÃO bloqueiam (comportam eventos).
    if (!eventRoom && participantCount > room.capacity) {
      setShowCapacityModal(true);
      return false;
    }

    const conflict = hasTimeConflict(room.id, date, startTime, endTime, bookings);
    if (conflict) {
      setConflictBooking(conflict);
      const slot = getNextAvailableSlot(room.id, date, durationMinutes, bookings, startTime);
      setSuggestedSlot(slot);
      setShowConflictModal(true);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // Upload attachments to Supabase Storage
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
        `Não foi possível enviar os seguintes anexos:\n- ${failedUploads.join("\n- ")}\n\nA reserva será salva sem eles.`
      );
    }

    await addBooking({
      roomId: room.id,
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
      attachments: uploadedNames.length > 0 ? uploadedNames : undefined,
      notes: notes.trim() || undefined,
    });

    setSubmitted(true);
    setTimeout(() => navigate(`/sala/${room.id}`), 2000);
  };

  const switchToRoom = (newRoom: Room) => {
    setShowCapacityModal(false);
    navigate(`/reservar/${newRoom.id}`);
  };

  const applySuggestedSlot = () => {
    if (suggestedSlot) {
      setStartTime(suggestedSlot.startTime);
      setEndTime(suggestedSlot.endTime);
    }
    setShowConflictModal(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-success" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Reserva criada com sucesso!</h2>
        <p className="text-sm text-muted-foreground">
          {room.name} • {date} • {startTime} — {endTime}
        </p>
        <p className="text-xs text-muted-foreground mt-1">Redirecionando...</p>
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
          <span className="text-foreground font-medium">Nova Reserva</span>
        </div>
      </div>

      <h1 className="text-2xl font-semibold text-foreground mb-1">Nova Reserva</h1>
      <p className="text-sm text-muted-foreground mb-4">
        {room.name} • {room.floor}º Andar • Capacidade: {room.capacity} pessoas
      </p>

      {/* Room resources */}
      <div className="flex flex-wrap items-center gap-3 mb-6 p-3 bg-accent/30 rounded-md border border-border">
        <span className="text-xs font-medium text-muted-foreground mr-1">Recursos:</span>
        {room.hasVideoConference && (
          <span className="inline-flex items-center gap-1 text-xs text-foreground">
            <Video className="w-3.5 h-3.5 text-muted-foreground" /> VIDEOCONFERÊNCIA
          </span>
        )}
        {room.hasTV && (
          <span className="inline-flex items-center gap-1 text-xs text-foreground">
            <Tv className="w-3.5 h-3.5 text-muted-foreground" /> TV
          </span>
        )}
        {room.hasPhone && (
          <span className="inline-flex items-center gap-1 text-xs text-foreground">
            <Phone className="w-3.5 h-3.5 text-muted-foreground" /> TELEFONE
          </span>
        )}
        {room.hasCoffeeMachine && (
          <span className="inline-flex items-center gap-1 text-xs text-foreground">
            <Coffee className="w-3.5 h-3.5 text-muted-foreground" /> CAFETEIRA
          </span>
        )}
      </div>

      {roomLacksVC && (
        <div className="mb-4 bg-warning-bg border border-warning/20 rounded-md p-3 flex items-start gap-2 text-sm">
          <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-foreground">Esta sala não possui videoconferência</p>
            <p className="text-xs text-muted-foreground">
              Salas com VC: {suggestedRooms.filter(r => r.hasVideoConference).map(r => r.name).join(", ") || "Nenhuma compatível"}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <Label htmlFor="responsible">Responsável *</Label>
          <Input id="responsible" value={responsible} onChange={(e) => setResponsible(e.target.value)} placeholder="Nome do colaborador" className={errors.responsible ? "border-destructive" : ""} />
          {errors.responsible && <p className="text-xs text-destructive mt-1">{errors.responsible}</p>}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <Label htmlFor="participants">Nº de Participantes *</Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>Respeite a capacidade para conforto e segurança.</TooltipContent>
            </Tooltip>
          </div>
          <Input id="participants" type="number" min={1} value={participants} onChange={(e) => setParticipants(e.target.value)} placeholder="Ex: 8" className={errors.participants ? "border-destructive" : ""} />
          {errors.participants && <p className="text-xs text-destructive mt-1">{errors.participants}</p>}
          {participantCount > 0 && participantCount > room.capacity && !eventRoom && (
            <p className="text-xs text-destructive mt-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              Capacidade da sala: {room.capacity}. Serão sugeridas alternativas.
            </p>
          )}
          {participantCount > 0 && participantCount > room.capacity && eventRoom && (
            <p className="text-xs text-warning mt-1 flex items-center gap-1">
              <Info className="w-3 h-3" />
              {room.name} acomoda mais participantes do que a capacidade padrão — você pode solicitar cadeiras extras abaixo.
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="guests">Convidados</Label>
          <Input id="guests" value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="Nomes separados por vírgula" />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label htmlFor="date">Data *</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={errors.date ? "border-destructive" : ""} />
            {errors.date && <p className="text-xs text-destructive mt-1">{errors.date}</p>}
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

        {durationMinutes > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            Duração: {Math.floor(durationMinutes / 60)}h{durationMinutes % 60 > 0 ? `${durationMinutes % 60}min` : ""}
          </div>
        )}

        {leadTimeStatus === "too-late" && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-md p-3 flex items-start gap-2 text-sm">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-destructive">Sua reunião está próxima</p>
              <p className="text-xs text-muted-foreground">
                Lembre: reserva próxima do início. É necessário pelo menos {MIN_LEAD_TIME_MINUTES} minutos
                de antecedência — a reserva não pode ser processada. Ajuste o horário ou contate a recepção.
              </p>
            </div>
          </div>
        )}

        {leadTimeStatus === "near" && (
          <div className="bg-warning-bg border border-warning/30 rounded-md p-3 flex items-start gap-2 text-sm">
            <BellRing className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">Sua reunião está próxima</p>
              <p className="text-xs text-muted-foreground">
                Lembre: reserva próxima do início. Confirme presença e recursos com antecedência.
              </p>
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

        {needsVC && (
          <div className="bg-accent/50 rounded-md p-4 space-y-3 border border-accent-foreground/10">
            <p className="text-xs font-medium text-accent-foreground flex items-center gap-1">
              <Video className="w-3.5 h-3.5" /> Dados de Videoconferência
            </p>
            <div>
              <Label htmlFor="vcLink">Link de Videoconferência *</Label>
              <Input id="vcLink" value={vcLink} onChange={(e) => setVcLink(e.target.value)} placeholder="https://teams.microsoft.com/..." className={errors.vcLink ? "border-destructive" : ""} />
              {errors.vcLink && <p className="text-xs text-destructive mt-1">{errors.vcLink}</p>}
            </div>
            <div>
              <Label htmlFor="vcId">ID da Reunião</Label>
              <Input id="vcId" value={vcId} onChange={(e) => setVcId(e.target.value)} placeholder="Ex: 456-789-012" />
            </div>
          </div>
        )}

        {showVcChecklist && (
          <div className="bg-muted rounded-md p-4 space-y-2">
            <p className="text-xs font-medium text-foreground mb-2">✅ Checklist de Videoconferência</p>
            {[
              { key: "camera" as const, icon: Camera, label: "Câmera configurada" },
              { key: "microphone" as const, icon: Mic, label: "Microfone testado" },
              { key: "adapters" as const, icon: Cable, label: "Adaptadores disponíveis" },
              { key: "audioTest" as const, icon: Volume2, label: "Teste de áudio realizado" },
            ].map(({ key, icon: Icon, label }) => (
              <label key={key} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-background/50 rounded p-1 transition-colors">
                <Checkbox checked={vcChecklist[key]} onCheckedChange={(checked) => setVcChecklist((prev) => ({ ...prev, [key]: !!checked }))} />
                <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                {label}
                {vcChecklist[key] && <CheckCircle2 className="w-3.5 h-3.5 text-success ml-auto" />}
              </label>
            ))}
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
              onChange={handleFileChange}
              className="hidden"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="w-3.5 h-3.5" />
              Anexar arquivo
            </Button>
            <p className="text-[11px] text-muted-foreground mt-1">
              Pautas, apresentações ou documentos de apoio (opcional)
            </p>
          </div>
          {attachments.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {attachments.map((file, i) => (
                <div key={i} className="flex items-center gap-2 text-sm bg-accent/30 rounded px-2.5 py-1.5">
                  <Paperclip className="w-3 h-3 text-muted-foreground shrink-0" />
                  <span className="truncate flex-1">{file.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
                  <button type="button" onClick={() => removeAttachment(i)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="notes">Observações</Label>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Informações adicionais sobre a reunião..." rows={3} />
        </div>

        <div className="flex items-center gap-3 pt-4 border-t border-border">
          <Button type="submit" className="gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Criar Reserva
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
        </div>
      </form>

      <Dialog open={showCapacityModal} onOpenChange={setShowCapacityModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Capacidade excedida
            </DialogTitle>
            <DialogDescription>
              Esta sala comporta {room.capacity} pessoas e sua reunião tem {participantCount} participantes.
              {suggestedRooms.length > 0
                ? " Realize a troca para uma das salas abaixo:"
                : " Não há salas disponíveis com essa capacidade. Reduza o número de participantes."}
            </DialogDescription>
          </DialogHeader>
          {suggestedRooms.length > 0 && (
            <div className="space-y-2 max-h-48 overflow-auto">
              {suggestedRooms.map((r) => (
                <button
                  key={r.id}
                  onClick={() => switchToRoom(r)}
                  className="w-full text-left p-3 rounded-md border border-border hover:border-primary/50 hover:bg-accent/50 transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.floor}º Andar • {r.capacity} pessoas</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {r.hasVideoConference && <Video className="w-3.5 h-3.5 text-primary" />}
                    <Users className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium">{r.capacity}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCapacityModal(false)}>Voltar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showConflictModal} onOpenChange={setShowConflictModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Conflito de horário
            </DialogTitle>
            <DialogDescription>
              {conflictBooking && (
                <>
                  O horário solicitado conflita com a reserva de {conflictBooking.responsible} ({conflictBooking.startTime} — {conflictBooking.endTime}).
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          {suggestedSlot && (
            <div className="bg-accent/50 rounded-md p-3 text-sm">
              <p className="font-medium text-foreground mb-1">Próximo horário disponível:</p>
              <p className="text-accent-foreground">{suggestedSlot.startTime} — {suggestedSlot.endTime}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConflictModal(false)}>Ajustar manualmente</Button>
            {suggestedSlot && (
              <Button onClick={applySuggestedSlot}>Usar horário sugerido</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
