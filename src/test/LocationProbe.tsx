import { useLocation } from "react-router";

// Shows the address (path and search) in the page, so a test can check what
// the app wrote to the URL. It is a test tool: the app has nothing like it.
const LocationProbe = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="location">{`${pathname}${search}`}</output>;
};

export default LocationProbe;
