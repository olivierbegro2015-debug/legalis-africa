import { queryOptions } from "@tanstack/react-query";
import { getPartnerSpace, listFirmPartners } from "@/lib/partners.functions";
export const partnerSpaceOptions = () =>
  queryOptions({ queryKey: ["partners", "mine"], queryFn: () => getPartnerSpace(), staleTime: 30000 });
export const firmPartnersOptions = () =>
  queryOptions({ queryKey: ["partners", "firm"], queryFn: () => listFirmPartners(), staleTime: 30000 });
