import * as garden from "./layouts/garden";
import * as pit from "./layouts/pit";
import { useStyle } from "./style";

/** Dark and light are two layouts of the same content, not one layout in two colours. */
const useLayout = () => (useStyle().style === "garden" ? garden : pit);

export const Home = ({ started }: { started: boolean }) => {
  const { Home: Page } = useLayout();
  return <Page started={started} />;
};

export const Work = () => {
  const { Work: Page } = useLayout();
  return <Page />;
};

export const About = () => {
  const { About: Page } = useLayout();
  return <Page />;
};
