import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyPassword } from "../password";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";
import { findUserBySession, login, signup } from "./authService";

// Repository とパスワードの計算を偽物に差し替えて、DB を使わずにルールだけを確かめる
vi.mock("../password");
vi.mock("../repositories/sessionRepository");
vi.mock("../repositories/userRepository");

const users = vi.mocked(userRepository);
const sessions = vi.mocked(sessionRepository);
const verify = vi.mocked(verifyPassword);

type User = NonNullable<Awaited<ReturnType<typeof userRepository.findUserByEmail>>>;
type Session = NonNullable<Awaited<ReturnType<typeof sessionRepository.findSessionWithUser>>>;

const user = { id: 1n, passwordHash: "hash" } as User;

beforeEach(() => {
  vi.resetAllMocks();
});

describe("signup", () => {
  it("同じメールアドレスがあれば email_taken で、作らない", async () => {
    users.findUserByEmail.mockResolvedValue(user);

    const result = await signup({ username: "a", email: "a@example.com", password: "password" });
    expect(result).toEqual({ ok: false, reason: "email_taken" });
    expect(users.createUser).not.toHaveBeenCalled();
  });
});

describe("login", () => {
  it.each([
    ["ユーザーがいない", null, false],
    ["パスワードが違う", user, false],
  ])("%s なら invalid_credentials で、セッションを作らない", async (_, found, ok) => {
    users.findUserByEmail.mockResolvedValue(found);
    verify.mockResolvedValue(ok);

    expect(await login({ email: "a@example.com", password: "x" })).toEqual({
      ok: false,
      reason: "invalid_credentials",
    });
    expect(sessions.createSession).not.toHaveBeenCalled();
  });

  it("成功したら、30日後に切れるセッションを作ってトークンを返す", async () => {
    users.findUserByEmail.mockResolvedValue(user);
    verify.mockResolvedValue(true);

    const result = await login({ email: "a@example.com", password: "password" });
    if (!result.ok) throw new Error("ログインに失敗した");
    expect(result.token).toMatch(/^[0-9a-f]{64}$/);
    const days = (result.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    expect(Math.round(days)).toBe(30);
    expect(sessions.createSession).toHaveBeenCalledWith(result.token, 1n, result.expiresAt);
  });
});

describe("findUserBySession", () => {
  it("期限切れのセッションなら null で、セッションを消す", async () => {
    sessions.findSessionWithUser.mockResolvedValue({
      expiresAt: new Date(Date.now() - 1000),
      user,
    } as Session);

    expect(await findUserBySession("token")).toBeNull();
    expect(sessions.deleteSession).toHaveBeenCalledWith("token");
  });

  it("期限内のセッションなら、そのユーザーを返す", async () => {
    sessions.findSessionWithUser.mockResolvedValue({
      expiresAt: new Date(Date.now() + 1000),
      user,
    } as Session);

    expect(await findUserBySession("token")).toBe(user);
  });
});
