import { queryOptions } from "@tanstack/react-query";
import { listFirmLegalFiles, listLegalFiles } from "@/lib/legal-file.functions";
export const legalFilesOptions = () =>
  queryOptions({ queryKey: ["legal-files", "mine"], queryFn: () => listLegalFiles(), staleTime: 30000 });
export const firmLegalFilesOptions = () =>
  queryOptions({ queryKey: ["legal-files", "firm"], queryFn: () => listFirmLegalFiles(), staleTime: 30000 });
