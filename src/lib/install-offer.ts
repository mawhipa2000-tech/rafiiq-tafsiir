/**
 * Where the "add to home screen" offer may appear.
 *
 * The signed-out welcome screen and the invite screen center a sign-in card in
 * the viewport, so an offer bar there would sit on top of the card a visitor
 * needs first. Everywhere else the app has room for it.
 */
export function showInstallOffer(pathname: string, signedIn: boolean): boolean {
  if (pathname.startsWith("/join/")) return false;
  if (pathname === "/" && !signedIn) return false;
  return true;
}
