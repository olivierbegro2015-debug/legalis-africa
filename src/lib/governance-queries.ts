import { queryOptions } from "@tanstack/react-query";
import { listDecisions, listFirmDecisions } from "@/lib/governance.functions";
export const decisionsOptions = () =>
  queryOptions({ queryKey: ["decisions", "mine"], queryFn: () => listDecisions(), staleTime: 30000 });
export const firmDecisionsOptions = () =>
  queryOptions({ queryKey: ["decisions", "firm"], queryFn: () => listFirmDecisions(), staleTime: 30000 });
