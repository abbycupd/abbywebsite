/**
 * Entry point for the private preview build (see build.mjs). It renders the
 * same components as /kerrie/, inside the same providers, but routes on the
 * URL hash so it can run as a single static page.
 */
import { useEffect, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import styles from "../../app/kerrie/kerrie.module.css";
import { KerrieProviders } from "../../app/kerrie/_components/providers";
import Town from "../../app/kerrie/page";
import Notices from "../../app/kerrie/notices/page";
import OurMap from "../../app/kerrie/map/page";
import Archives from "../../app/kerrie/archives/page";
import Wishlist from "../../app/kerrie/wishlist/page";
import Coffee from "../../app/kerrie/coffee/page";
import Cookies from "../../app/kerrie/cookies/page";
import Bakeries from "../../app/kerrie/bakeries/page";
import Outings from "../../app/kerrie/outings/page";
import Dictionary from "../../app/kerrie/dictionary/page";
import Gazette from "../../app/kerrie/gazette/page";
import Radio from "../../app/kerrie/radio/page";
import Cinema from "../../app/kerrie/cinema/page";
import Crumbs from "../../app/kerrie/crumbs/page";
import Library from "../../app/kerrie/library/page";
import Arcade from "../../app/kerrie/arcade/page";
import Pub from "../../app/kerrie/pub/page";
import Barista from "../../app/kerrie/barista/page";
import Travel from "../../app/kerrie/travel/page";
import PostOffice from "../../app/kerrie/post/page";
import Hall from "../../app/kerrie/hall/page";
import Surf from "../../app/kerrie/surf/page";
import House from "../../app/kerrie/house/page";
import { currentRoute, onNavigate } from "./router";

const ROUTES: Record<string, ComponentType> = {
  "": Town,
  notices: Notices,
  map: OurMap,
  archives: Archives,
  wishlist: Wishlist,
  coffee: Coffee,
  cookies: Cookies,
  bakeries: Bakeries,
  outings: Outings,
  dictionary: Dictionary,
  gazette: Gazette,
  radio: Radio,
  cinema: Cinema,
  crumbs: Crumbs,
  library: Library,
  arcade: Arcade,
  pub: Pub,
  barista: Barista,
  travel: Travel,
  post: PostOffice,
  hall: Hall,
  surf: Surf,
  house: House,
};

(window as Window & { __kerriePreview?: { query: string; anchor: string } }).__kerriePreview ??= { query: "", anchor: "" };

function App() {
  const [route, setRoute] = useState(currentRoute);
  const [visit, setVisit] = useState(0);
  useEffect(
    () =>
      onNavigate(() => {
        setRoute(currentRoute());
        setVisit((v) => v + 1);
        window.scrollTo(0, 0);
      }),
    [],
  );
  const Page = ROUTES[route] ?? Town;
  return (
    <div className={`${styles.root} kp-fonts`}>
      <KerrieProviders>
        <Page key={`${route}:${visit}`} />
      </KerrieProviders>
    </div>
  );
}

createRoot(document.getElementById("app")!).render(<App />);
