import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../api/query-keys";
import { getDifficulties } from "../api/difficulties";

const useDifficulties = () => {
  return useQuery({
    queryKey: queryKeys.difficulties,
    queryFn: getDifficulties,
  });
};

export default useDifficulties;
