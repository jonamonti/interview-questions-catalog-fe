import { Route, Routes, useParams } from "react-router";
import AllQuestionsPage from "../pages/AllQuestionsPage";
import HomePage from "../pages/HomePage";
import QuestionDetail from "../pages/QuestionDetail";
import LocationProbe from "./LocationProbe";

const DetailAlone = () => <QuestionDetail rawId={useParams().id ?? ""} />;

// The pages of the app, with the same addresses as router.tsx (without the App
// shell: analytics, banner, error screen), and the current address shown. With
// `detailOnly`, a question address shows the answer alone, without the list.
const AppRoutes = ({ detailOnly = false }: { detailOnly?: boolean }) => (
  <>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/questions/:id"
        element={detailOnly ? <DetailAlone /> : <HomePage />}
      />
      <Route path="/all" element={<AllQuestionsPage />} />
    </Routes>
    <LocationProbe />
  </>
);

export default AppRoutes;
