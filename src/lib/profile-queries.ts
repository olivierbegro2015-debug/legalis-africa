import { queryOptions } from "@tanstack/react-query";
import { getProfile } from "@/lib/profile.functions";
export const profileOptions = () =>
  queryOptions({ queryKey: ["profile"], queryFn: () => getProfile(), staleTime: 30000 });
