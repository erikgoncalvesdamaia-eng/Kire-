import { queryOptions } from "@tanstack/react-query";
import { getDashboard, listConnections, listKeys, listLogs, listMappings } from "./connect.functions";

export const dashboardQuery = queryOptions({ queryKey: ["dashboard"], queryFn: () => getDashboard(), refetchInterval: 5000 });
export const logsQuery = queryOptions({ queryKey: ["logs"], queryFn: () => listLogs() });
export const connectionsQuery = queryOptions({ queryKey: ["connections"], queryFn: () => listConnections() });
export const mappingsQuery = queryOptions({ queryKey: ["mappings"], queryFn: () => listMappings() });
export const keysQuery = queryOptions({ queryKey: ["keys"], queryFn: () => listKeys() });
