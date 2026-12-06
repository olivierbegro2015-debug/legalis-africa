import { queryOptions } from "@tanstack/react-query";
import { getSankofaAvailability } from "@/lib/sankofa.functions";
export const sankofaOptions = () =>
  queryOptions({
    queryKey: ["sankofa-availability"],
    queryFn: () => getSankofaAvailability(),
    staleTime: 60000,
  });
