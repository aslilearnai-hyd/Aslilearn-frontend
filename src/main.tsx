import { installAuthFetchInterceptor } from "./lib/auth-fetch-interceptor";
import { getUser } from "./lib/auth-utils";
import {
  installStaleBundleRecovery,
  syncAppBuildAndRecoverStaleBundle,
} from "./lib/client-cache-reset";
import { isV2 } from "./v2/pages";

installAuthFetchInterceptor();
installStaleBundleRecovery();
syncAppBuildAndRecoverStaleBundle();

// Old and new screens each bring their own CSS, so one page load runs only one of them.
const { pathname } = window.location;
if (isV2(pathname, getUser()?.role) || (import.meta.env.DEV && pathname === "/v2/kit")) {
  import("./v2/main");
} else {
  import("./old-main");
}
