import { queryOptions } from "@tanstack/react-query";
import { listFiscal, listFirmFiscal } from "@/lib/fiscalis.functions";
export const fiscalOptions = () =>
  queryOptions({ queryKey: ["fiscal", "mine"], queryFn: () => listFiscal(), staleTime: 30000 });
export const firmFiscalOptions = () =>
  queryOptions({ queryKey: ["fiscal", "firm"], queryFn: () => listFirmFiscal(), staleTime: 30000 });
