import { beforeEach, describe, expect, it } from "vitest";
import { captureUtm, readLeadAttribution } from "@/lib/utm-attribution";

const visit = (path: string) => window.history.replaceState({}, "", path);

describe("UTM attribution", () => {
  beforeEach(() => {
    localStorage.clear();
    visit("/");
  });

  it("saves UTMs and fbclid under ec_utm and keeps them on a later page without UTMs", () => {
    visit("/?utm_source=facebook&utm_medium=paid&utm_campaign=dic&utm_content=video_a&utm_term=b1&fbclid=IwAR123");
    captureUtm();
    const landing = window.location.href;

    visit("/privacy");
    captureUtm();

    expect(JSON.parse(localStorage.getItem("ec_utm") ?? "{}")).toMatchObject({ utm_content: "video_a", fbclid: "IwAR123" });
    expect(readLeadAttribution()).toMatchObject({
      utm_source: "facebook",
      utm_medium: "paid",
      utm_campaign: "dic",
      utm_content: "video_a",
      utm_term: "b1",
      fbclid: "IwAR123",
      landing_url: landing,
    });
  });

  it("replaces the saved UTMs when a new ad link arrives", () => {
    visit("/?utm_source=facebook&utm_content=video_a&fbclid=old");
    captureUtm();
    visit("/?utm_source=tiktok&utm_content=video_b");
    captureUtm();

    expect(readLeadAttribution()).toMatchObject({ utm_source: "tiktok", utm_content: "video_b", fbclid: null });
  });

  it("returns empty values when nothing was ever saved", () => {
    captureUtm();
    expect(localStorage.getItem("ec_utm")).toBeNull();
    expect(readLeadAttribution()).toMatchObject({ utm_source: null, utm_content: null, fbclid: null, landing_url: window.location.href });
  });
});
