import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Armchair, Mail, CheckCircle2 } from "lucide-react";

interface Props {
  roomName: string;
  date: string;
  startTime: string;
  endTime: string;
  participants: number;
  capacity: number;
  responsible: string;
}

const SUPPORT_EMAIL = "suporte.facilities@kinea.com.br";

/**
 * Botão/painel exclusivo das salas 21 e 42 (que comportam eventos):
 * permite solicitar cadeiras extras em vez de trocar de sala.
 */
export default function ExtraChairsRequest(props: Props) {
  const { roomName, date, startTime, endTime, participants, capacity, responsible } = props;
  const suggested = Math.max(1, participants - capacity);
  const [extras, setExtras] = useState<string>(String(suggested));
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);

  // Recalcula automaticamente sempre que participantes/capacidade mudarem,
  // a menos que o usuário tenha editado manualmente o campo.
  useEffect(() => {
    if (!touched) {
      setExtras(String(Math.max(1, participants - capacity)));
    }
  }, [participants, capacity, touched]);

  const handleRequest = () => {
    const subject = `Solicitação de cadeiras extras — ${roomName} — ${date} ${startTime}`;
    const body = [
      "Olá,",
      "",
      `Gostaria de solicitar cadeiras extras para a reunião abaixo na ${roomName}:`,
      "",
      `• Data: ${date}`,
      `• Horário: ${startTime} — ${endTime}`,
      `• Responsável: ${responsible || "(a informar)"}`,
      `• Participantes previstos: ${participants}`,
      `• Capacidade padrão da sala: ${capacity}`,
      `• Cadeiras extras solicitadas: ${extras}`,
      "",
      "Obrigado!",
    ].join("\n");
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = url;
    setSent(true);
  };

  return (
    <div className="rounded-md border border-primary/20 bg-primary/5 p-3 space-y-2">
      <div className="flex items-start gap-2">
        <Armchair className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-foreground">
            Cadeiras extras para {roomName}
          </p>
          <p className="text-xs text-muted-foreground">
            Você indicou <strong>{participants}</strong> participantes e a sala comporta{" "}
            <strong>{capacity}</strong>. Calculamos automaticamente{" "}
            <strong>{Math.max(1, participants - capacity)}</strong> cadeira(s) extra(s).
            Você pode ajustar o valor antes de enviar a solicitação.
          </p>
        </div>
      </div>
      <div className="flex items-end gap-2">
        <div className="w-28">
          <Label htmlFor="extra-chairs" className="text-xs">Cadeiras extras</Label>
          <Input
            id="extra-chairs"
            type="number"
            min={1}
            value={extras}
            onChange={(e) => { setTouched(true); setExtras(e.target.value); }}
          />
        </div>
        <Button type="button" size="sm" className="gap-1.5" onClick={handleRequest}>
          <Mail className="w-3.5 h-3.5" />
          Solicitar suporte para cadeiras extras
        </Button>
        {sent && (
          <span className="inline-flex items-center gap-1 text-xs text-success">
            <CheckCircle2 className="w-3.5 h-3.5" /> Solicitação aberta no Outlook
          </span>
        )}
      </div>
    </div>
  );
}
