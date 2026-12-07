import { queryOptions } from "@tanstack/react-query";
import { listFirmPayments, listMyPayments } from "@/lib/payments.functions";
export const myPaymentsOptions = () =>
  queryOptions({ queryKey: ["payments", "mine"], queryFn: () => listMyPayments(), staleTime: 15000 });
export const firmPaymentsOptions = () =>
  queryOptions({ queryKey: ["payments", "firm"], queryFn: () => listFirmPayments(), staleTime: 15000 });
