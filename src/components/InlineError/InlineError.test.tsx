import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import InlineError from "./InlineError";

describe("InlineError", () => {
  it("tells the visitor what went wrong, as an alert", () => {
    // ACT
    render(
      <InlineError
        title="The questions didn't load"
        text="The API didn't answer."
        actionLabel="Try again"
        onAction={() => undefined}
      />,
    );

    // ASSERT
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The questions didn't load",
    );
  });

  it("runs the action when the button is pressed", async () => {
    // ARRANGE
    const onAction = vi.fn();
    render(
      <InlineError
        title="The questions didn't load"
        text="The API didn't answer."
        actionLabel="Try again"
        onAction={onAction}
      />,
    );

    // ACT
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    // ASSERT
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
