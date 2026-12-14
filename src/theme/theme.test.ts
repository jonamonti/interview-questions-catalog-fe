import { describe, expect, it, vi } from "vitest";
import { setMedia } from "../test/browser";
import themeInit from "./theme-init.js?raw";
import { chooseTheme, readSavedTheme } from "./theme";

// The script in the page's head runs before the app and sets the theme before
// the first paint, so the page never flashes the wrong one
const runHeadScript = () => {
  document.documentElement.removeAttribute("data-theme");
  new Function(themeInit)();
  return document.documentElement.dataset.theme;
};

const systemIsLight = () => setMedia((query) => query.includes("light"));

describe("the theme script in the head", () => {
  it("uses the saved choice first", () => {
    // ARRANGE
    localStorage.setItem("theme", "light");

    // ACT & ASSERT
    expect(runHeadScript()).toBe("light");
  });

  it("a saved choice beats the system setting", () => {
    // ARRANGE
    systemIsLight();
    localStorage.setItem("theme", "dark");

    // ACT & ASSERT
    expect(runHeadScript()).toBe("dark");
  });

  it("follows the system when nothing is saved", () => {
    // ARRANGE
    systemIsLight();

    // ACT & ASSERT
    expect(runHeadScript()).toBe("light");
  });

  it("is dark with nothing saved and no light preference", () => {
    // ACT & ASSERT
    expect(runHeadScript()).toBe("dark");
  });

  it("ignores a saved value that is not a theme", () => {
    // ARRANGE
    localStorage.setItem("theme", "purple");

    // ACT & ASSERT
    expect(runHeadScript()).toBe("dark");
  });

  it("follows the system when the browser blocks storage", () => {
    // ARRANGE
    systemIsLight();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    // ACT & ASSERT
    expect(runHeadScript()).toBe("light");
  });
});

describe("saving the theme", () => {
  it("reads back what chooseTheme saved", () => {
    // ACT
    chooseTheme("light");

    // ASSERT
    expect(readSavedTheme()).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("reads null when nothing is saved or the value is wrong", () => {
    // ARRANGE
    expect(readSavedTheme()).toBeNull();
    localStorage.setItem("theme", "nope");

    // ACT & ASSERT
    expect(readSavedTheme()).toBeNull();
  });
});
