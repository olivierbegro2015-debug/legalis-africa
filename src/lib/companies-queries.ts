import { queryOptions } from "@tanstack/react-query";
import { listCompanies } from "@/lib/companies.functions";
export const companiesOptions = () =>
  queryOptions({ queryKey: ["companies"], queryFn: () => listCompanies(), staleTime: 30000 });
