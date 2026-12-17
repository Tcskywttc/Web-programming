import { fetchStats } from "../api/todos";
import { useRequest } from "./useRequest";

export function useStats() {
  return useRequest(fetchStats);
}
