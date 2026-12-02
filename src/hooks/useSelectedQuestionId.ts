import { useParams } from "react-router";

// The id in the URL as a number, or undefined when it is missing or not a
// positive integer.
export const parseQuestionId = (raw: string | undefined): number | undefined =>
  raw === undefined || !/^[1-9]\d*$/.test(raw) ? undefined : Number(raw);

const useSelectedQuestionId = (): number | undefined => {
  const { id } = useParams();
  return parseQuestionId(id);
};

export default useSelectedQuestionId;
