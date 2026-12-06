import { queryOptions } from "@tanstack/react-query";
import { getReviewerAccess, listTriage } from "@/lib/triage.functions";
export const triageOptions = () =>
  queryOptions({ queryKey: ["triage"], queryFn: () => listTriage(), staleTime: 15000 });
export const reviewerAccessOptions = () =>
  queryOptions({ queryKey: ["reviewer-access"], queryFn: () => getReviewerAccess(), staleTime: 60000 });
