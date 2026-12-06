import { queryOptions } from "@tanstack/react-query";
import { listMissions } from "@/lib/missions.functions";
export const missionOptions = () =>
  queryOptions({ queryKey: ["missions"], queryFn: () => listMissions(), staleTime: 30000 });
