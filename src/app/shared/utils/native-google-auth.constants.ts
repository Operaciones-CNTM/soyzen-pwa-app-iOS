/** Deep link scheme must match Capacitor `appId` / Info.plist URL type. */
export const NATIVE_GOOGLE_AUTH_SCHEME = "com.soyzen.app";

/** Path used by the system browser bridge to return into the Capacitor app. */
export const NATIVE_GOOGLE_AUTH_CALLBACK_PATH = "auth/google";

export const NATIVE_GOOGLE_AUTH_CALLBACK_URL = `${NATIVE_GOOGLE_AUTH_SCHEME}://${NATIVE_GOOGLE_AUTH_CALLBACK_PATH}`;

/** Query flag on the hosted web login used as OAuth bridge for iOS/Android. */
export const NATIVE_GOOGLE_BRIDGE_QUERY = "nativeGoogleBridge";

/**
 * Google only accepts this redirect on the Firebase web client.
 * The iOS session intercepts the authorization code before the page loads.
 */
export const IOS_GOOGLE_CONTINUE_URI =
  "https://andromeda-soyzen.firebaseapp.com/__/auth/handler";
