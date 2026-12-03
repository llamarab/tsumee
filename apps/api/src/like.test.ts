import { describe, expect, it } from "vitest";
import { escapeLikePattern } from "./like";

describe("escapeLikePattern(LIKE の記号をただの文字にする)", () => {
  it("% と _ の前に \\ を付ける", () => {
    expect(escapeLikePattern("100%_ok")).toBe("100\\%\\_ok");
  });

  it("\\ 自体も \\\\ にする", () => {
    expect(escapeLikePattern("a\\b")).toBe("a\\\\b");
  });

  it("記号が無ければそのまま", () => {
    expect(escapeLikePattern("日記")).toBe("日記");
  });
});
