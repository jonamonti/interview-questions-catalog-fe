import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { setMedia } from "../../test/browser";
import ThemeSwitch from "./ThemeSwitch";

const theme = () => document.documentElement.dataset.theme;
const darkSwitch = () => screen.getByRole("switch", { name: "Dark mode" });

describe("ThemeSwitch", () => {
  it("is on in the dark theme, and off after it switches to light", async () => {
    // ARRANGE
    document.documentElement.dataset.theme = "dark";
    const user = userEvent.setup();
    render(<ThemeSwitch />);
    expect(darkSwitch()).toHaveAttribute("aria-checked", "true");

    // ACT
    await user.click(darkSwitch());

    // ASSERT
    expect(darkSwitch()).toHaveAttribute("aria-checked", "false");
    expect(theme()).toBe("light");
  });

  it("switches back to dark", async () => {
    // ARRANGE
    document.documentElement.dataset.theme = "light";
    const user = userEvent.setup();
    render(<ThemeSwitch />);

    // ACT
    await user.click(darkSwitch());

    // ASSERT
    expect(darkSwitch()).toHaveAttribute("aria-checked", "true");
    expect(theme()).toBe("dark");
  });

  it("remembers the choice in the browser", async () => {
    // ARRANGE
    document.documentElement.dataset.theme = "dark";
    const user = userEvent.setup();
    render(<ThemeSwitch />);

    // ACT
    await user.click(darkSwitch());

    // ASSERT
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("still switches when the browser refuses to save (a private window)", async () => {
    // ARRANGE
    document.documentElement.dataset.theme = "dark";
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const user = userEvent.setup();
    render(<ThemeSwitch />);

    // ACT
    await user.click(darkSwitch());

    // ASSERT
    expect(theme()).toBe("light");
    expect(darkSwitch()).toHaveAttribute("aria-checked", "false");
  });

  it("shows the system's theme when nothing is applied yet", () => {
    // ARRANGE: no data-theme attribute and a light system: the hook reads the
    // attribute, which the head script sets before the app starts
    setMedia((query) => query.includes("light"));

    // ACT
    render(<ThemeSwitch />);

    // ASSERT: without the attribute the app counts as dark, the head script's job
    // is tested in theme.test.ts
    expect(darkSwitch()).toHaveAttribute("aria-checked", "true");
  });
});
