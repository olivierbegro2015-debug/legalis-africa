import { queryOptions } from "@tanstack/react-query";
import { listAudit } from "@/lib/audit.functions";
export const auditOptions = () =>
  queryOptions({ queryKey: ["audit"], queryFn: () => listAudit(), staleTime: 15000 });
