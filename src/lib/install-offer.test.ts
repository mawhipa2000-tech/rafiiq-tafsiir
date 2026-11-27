import { describe, expect, it } from "vitest";

import { showInstallOffer } from "./install-offer";

describe("showInstallOffer", () => {
  it("stays off the signed-out welcome screen", () => {
    expect(showInstallOffer("/", false)).toBe(false);
  });

  it("shows on the circles list once signed in", () => {
    expect(showInstallOffer("/", true)).toBe(true);
  });

  it("stays off the invite screen, signed in or not", () => {
    expect(showInstallOffer("/join/0B916C", false)).toBe(false);
    expect(showInstallOffer("/join/0B916C", true)).toBe(false);
  });

  it("shows inside a circle and on its report", () => {
    const id = "107350c0-9319-4ed3-a873-31877d8685d4";
    expect(showInstallOffer(`/circle/${id}`, true)).toBe(true);
    expect(showInstallOffer(`/circle/${id}/report`, true)).toBe(true);
  });
});
