import { Outlet } from "react-router";
import PageViews from "./analytics/PageViews";
import ConsentBanner from "./components/ConsentBanner/ConsentBanner";

const App = () => {
  return (
    <>
      <Outlet />
      <PageViews />
      <ConsentBanner />
    </>
  );
};

export default App;
