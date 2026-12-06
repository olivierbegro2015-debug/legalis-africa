import { queryOptions } from "@tanstack/react-query";
import { listExchange } from "@/lib/mission-exchange.functions";
export const exchangeOptions = (missionId: string) =>
  queryOptions({
    queryKey: ["mission-exchange", missionId],
    queryFn: () => listExchange({ data: { mission_id: missionId } }),
    staleTime: 15000,
  });
