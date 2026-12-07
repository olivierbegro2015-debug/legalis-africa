import { queryOptions } from "@tanstack/react-query";
import { listFirmMonthlyControls, listMyMonthlyControls } from "@/lib/monthly-control.functions";
export const myControlsOptions = () =>
  queryOptions({ queryKey: ["monthly-controls", "mine"], queryFn: () => listMyMonthlyControls(), staleTime: 30000 });
export const firmControlsOptions = () =>
  queryOptions({ queryKey: ["monthly-controls", "firm"], queryFn: () => listFirmMonthlyControls(), staleTime: 15000 });
