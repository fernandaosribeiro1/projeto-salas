import { Button } from "@/components/ui/button";
import { Mail, ShieldCheck } from "lucide-react";
import { BUILDING_ADMIN_EMAIL, isOutsideReceptionHours } from "@/data/rooms";

interface Props {
  date: string;
  startTime: string;
  endTime: string;
  roomName: string;
  responsible: string;
  floor: number;
}

/**
 * Bloco mostrado quando a reserva ocorre fora do expediente da recepção
 * (antes de 08h30 ou depois de 19h00). Abre o cliente de e-mail do usuário
 * já endereçado à administração do prédio, com um corpo pré-preenchido onde
 * a pessoa escreve manualmente o nome dos convidados que devem ser liberados.
 */
export default function AccessReleaseRequest({
  date,
  startTime,
  endTime,
  roomName,
  responsible,
  floor,
}: Props) {
  if (!isOutsideReceptionHours(startTime)) return null;

  const buildSubject = () =>
    `Solicitação de liberação de acesso — ${roomName} — ${date} ${startTime}`;

  const buildBody = () => {
    const lines = [
      "Olá!",
      "",
      `Solicito liberação de acesso ao prédio para a reunião abaixo, que ocorrerá no seguinte horário: ${startTime} às ${endTime} (${date}), no andar ${floor}.`,
      "",
      `Por favor, liberar o acesso direto ao ${floor}º andar para as seguintes pessoas:`,
      "",
      "- (escreva aqui os nomes dos convidados, um por linha)",
      "",
      "Atenciosamente,",
      responsible || "(nome do responsável pela reserva)",
    ];
    return lines.join("\n");
  };

  const handleSend = () => {
    const url = `mailto:${BUILDING_ADMIN_EMAIL}?subject=${encodeURIComponent(
      buildSubject()
    )}&body=${encodeURIComponent(buildBody())}`;
    window.location.href = url;
  };

  return (
    <div className="rounded-md border border-warning/30 bg-warning-bg/40 p-4 space-y-3">
      <div className="flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-warning shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-foreground">
            Liberação de acesso fora do expediente
          </p>
          <p className="text-xs text-muted-foreground">
            Esta reunião está marcada para um horário sem recepcionista.
            Clique no botão abaixo para abrir um e-mail já endereçado à
            administração do prédio e escreva, no corpo do e-mail, os nomes
            das pessoas que devem ser liberadas.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          className="gap-1.5"
          onClick={handleSend}
        >
          <Mail className="w-3.5 h-3.5" />
          Enviar e-mail de liberação
        </Button>
        <span className="text-[11px] text-muted-foreground">
          Para: {BUILDING_ADMIN_EMAIL}
        </span>
      </div>
    </div>
  );
}
