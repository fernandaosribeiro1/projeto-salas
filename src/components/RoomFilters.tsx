import { Filters } from "@/pages/Index";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RoomFiltersProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export default function RoomFilters({ filters, onChange }: RoomFiltersProps) {
  const hasActiveFilters = filters.floor !== null || filters.minCapacity > 0 || filters.hasVC;

  const clearFilters = () => onChange({ floor: null, minCapacity: 0, hasVC: false });

  return (
    <div className="fluent-card p-4 mb-6 flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <SlidersHorizontal className="w-4 h-4" />
        Filtros
      </div>

      <div className="flex items-center gap-2">
        <Label className="text-xs text-muted-foreground">Andar</Label>
        <Select
          value={filters.floor?.toString() || "all"}
          onValueChange={(v) => onChange({ ...filters, floor: v === "all" ? null : Number(v) })}
        >
          <SelectTrigger className="w-28 h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="2">2º Andar</SelectItem>
            <SelectItem value="4">4º Andar</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Label className="text-xs text-muted-foreground">Capacidade mín.</Label>
        <Select
          value={filters.minCapacity.toString()}
          onValueChange={(v) => onChange({ ...filters, minCapacity: Number(v) })}
        >
          <SelectTrigger className="w-24 h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Qualquer</SelectItem>
            <SelectItem value="4">4+</SelectItem>
            <SelectItem value="6">6+</SelectItem>
            <SelectItem value="8">8+</SelectItem>
            <SelectItem value="10">10+</SelectItem>
            <SelectItem value="14">14+</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id="vc-filter"
          checked={filters.hasVC}
          onCheckedChange={(checked) => onChange({ ...filters, hasVC: checked })}
          className="scale-90"
        />
        <Label htmlFor="vc-filter" className="text-xs text-muted-foreground cursor-pointer">
          Videoconferência
        </Label>
      </div>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs gap-1 text-muted-foreground hover:text-foreground ml-auto">
          <X className="w-3 h-3" />
          Limpar filtros
        </Button>
      )}
    </div>
  );
}