import type { Grupo } from "@/domain/grupos";
import { STATUS } from "./rotulos";

const CORES: Record<Grupo["status"], string> = {
  aberto: "bg-green-100 text-green-800",
  fechado: "bg-amber-100 text-amber-800",
  pausado: "bg-gray-200 text-gray-700",
};

export function BadgeStatus({ status }: { status: Grupo["status"] }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${CORES[status]}`}>
      {STATUS[status]}
    </span>
  );
}
