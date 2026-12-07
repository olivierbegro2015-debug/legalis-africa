import { queryOptions } from "@tanstack/react-query";
import { listContracts, listFirmContracts } from "@/lib/contracts.functions";
export const contractsOptions = () =>
  queryOptions({ queryKey: ["contracts", "mine"], queryFn: () => listContracts(), staleTime: 30000 });
export const firmContractsOptions = () =>
  queryOptions({ queryKey: ["contracts", "firm"], queryFn: () => listFirmContracts(), staleTime: 30000 });
