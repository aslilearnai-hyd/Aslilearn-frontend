import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { getUser } from "./lib/auth-utils";
import { isV2 } from "./v2/pages";

// The old app moved to an address of the new screens: load it fresh, main.tsx then starts the new app.
const openNewScreen = () => {
  if (isV2(window.location.pathname, getUser()?.role)) window.location.reload();
};
for (const name of ["pushState", "replaceState"] as const) {
  const original = history[name];
  history[name] = function (...args) {
    original.apply(this, args);
    openNewScreen();
  };
}
window.addEventListener("popstate", openNewScreen);

createRoot(document.getElementById("root")!).render(<App />);
