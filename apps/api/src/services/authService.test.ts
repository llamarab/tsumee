import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMail } from "../mailer";
import { hashPassword, verifyPassword } from "../password";
import * as pendingSignupRepository from "../repositories/pendingSignupRepository";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";
import {
  findUserBySession,
  login,
  MAX_CODE_ATTEMPTS,
  resendSignupCode,
  signup,
  verifySignup,
} from "./authService";

// Repository とパスワードの計算を偽物に差し替えて、DB を使わずにルールだけを確かめる
vi.mock("../mailer");
vi.mock("../password");
vi.mock("../repositories/pendingSignupRepository");
vi.mock("../repositories/sessionRepository");
vi.mock("../repositories/userRepository");
// トランザクションは、DB を使わずに渡された処理をそのまま動かす
vi.mock("../repositories/db", () => ({
  runInTransaction: (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
}));

const users = vi.mocked(userRepository);
const sessions = vi.mocked(sessionRepository);
const verify = vi.mocked(verifyPassword);
const pendings = vi.mocked(pendingSignupRepository);
const mail = vi.mocked(sendMail);

type User = NonNullable<Awaited<ReturnType<typeof userRepository.findUserByEmail>>>;
type Pending = NonNullable<
  Awaited<ReturnType<typeof pendingSignupRepository.findPendingSignupByToken>>
>;
type Session = NonNullable<Awaited<ReturnType<typeof sessionRepository.findSessionWithUser>>>;

const user = { id: 1n, passwordHash: "hash" } as User;

beforeEach(() => {
  vi.resetAllMocks();
});

const sha256 = (text: string) => crypto.createHash("sha256").update(text).digest("hex");
const input = { username: "a", email: "a@example.com", password: "password" };

/** 仮登録(コードは 123456、10分後まで有効、まだ間違えていない、2分前に送った) */
function pending(overrides: Partial<Pending> = {}): Pending {
  return {
    id: 7n,
    token: "t".repeat(64),
    username: "a",
    email: "a@example.com",
    passwordHash: "hash",
    codeHash: sha256("123456"),
    attempts: 0,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    lastSentAt: new Date(Date.now() - 2 * 60 * 1000),
    createdAt: new Date(),
    ...overrides,
  };
}

describe("signup(仮登録してコードを送る)", () => {
  it("同じメールアドレスのユーザーがいれば email_taken で、仮登録もメールもしない", async () => {
    users.findUserByEmail.mockResolvedValue(user);

    expect(await signup(input)).toEqual({ ok: false, reason: "email_taken" });
    expect(pendings.createPendingSignup).not.toHaveBeenCalled();
    expect(mail).not.toHaveBeenCalled();
  });

  it("古い仮登録を消して作り直し、6桁のコードを送る。DB にはコードのハッシュを入れる", async () => {
    users.findUserByEmail.mockResolvedValue(null);
    vi.mocked(hashPassword).mockResolvedValue("hash");

    const result = await signup(input);
    if (!result.ok) throw new Error("仮登録に失敗した");
    expect(result.token).toMatch(/^[0-9a-f]{64}$/);
    expect(pendings.deletePendingSignupsByEmail).toHaveBeenCalledWith("a@example.com");

    const code = /認証コード: (\d{6})/.exec(mail.mock.calls[0]![0].text)?.[1];
    expect(code).toBeDefined();
    expect(mail.mock.calls[0]![0].to).toBe("a@example.com");
    const saved = pendings.createPendingSignup.mock.calls[0]![0];
    expect(saved).toMatchObject({ token: result.token, passwordHash: "hash" });
    expect(saved.codeHash).toBe(sha256(code!));
    expect(Math.round((saved.expiresAt.getTime() - Date.now()) / 60000)).toBe(10);
  });

  it("メールを送れなければ mail_failed で、仮登録を消す", async () => {
    users.findUserByEmail.mockResolvedValue(null);
    mail.mockRejectedValue(new Error("SMTP に接続できない"));

    expect(await signup(input)).toMatchObject({ ok: false, reason: "mail_failed" });
    expect(pendings.deletePendingSignupsByEmail).toHaveBeenLastCalledWith("a@example.com");
  });
});

describe("verifySignup(コードを確かめて本登録)", () => {
  const token = "t".repeat(64);

  it.each([
    ["仮登録がない", null, "not_found"],
    [
      `${MAX_CODE_ATTEMPTS}回間違えた`,
      pending({ attempts: MAX_CODE_ATTEMPTS }),
      "too_many_attempts",
    ],
    ["期限が切れた", pending({ expiresAt: new Date(Date.now() - 1000) }), "expired"],
  ])("%s なら、正しいコードでも作らない", async (_, found, reason) => {
    pendings.findPendingSignupByToken.mockResolvedValue(found);

    expect(await verifySignup({ token, code: "123456" })).toEqual({ ok: false, reason });
    expect(users.createUser).not.toHaveBeenCalled();
  });

  it("コードが違えば invalid_code で、間違えた回数を増やす", async () => {
    pendings.findPendingSignupByToken.mockResolvedValue(pending());

    expect(await verifySignup({ token, code: "000000" })).toEqual({
      ok: false,
      reason: "invalid_code",
    });
    expect(pendings.incrementAttempts).toHaveBeenCalledWith(7n);
    expect(users.createUser).not.toHaveBeenCalled();
  });

  it(`${MAX_CODE_ATTEMPTS}回目に間違えたら、too_many_attempts を返す`, async () => {
    pendings.findPendingSignupByToken.mockResolvedValue(
      pending({ attempts: MAX_CODE_ATTEMPTS - 1 }),
    );

    expect(await verifySignup({ token, code: "000000" })).toEqual({
      ok: false,
      reason: "too_many_attempts",
    });
  });

  it("合っていたら、仮登録の内容でユーザーを作り、仮登録を消す", async () => {
    pendings.findPendingSignupByToken.mockResolvedValue(pending());
    users.findUserByEmail.mockResolvedValue(null);
    users.createUser.mockResolvedValue({ ...user, id: 9n });

    expect(await verifySignup({ token, code: "123456" })).toEqual({ ok: true, userId: 9n });
    expect(users.createUser).toHaveBeenCalledWith(
      { username: "a", email: "a@example.com", passwordHash: "hash" },
      "tx",
    );
    expect(pendings.deletePendingSignup).toHaveBeenCalledWith(7n, "tx");
    expect(pendings.deletePendingSignupsByEmail).toHaveBeenCalledWith("a@example.com");
  });

  it("確認している間に同じメールアドレスで登録されていたら email_taken", async () => {
    pendings.findPendingSignupByToken.mockResolvedValue(pending());
    users.findUserByEmail.mockResolvedValue(user);

    expect(await verifySignup({ token, code: "123456" })).toEqual({
      ok: false,
      reason: "email_taken",
    });
    expect(users.createUser).not.toHaveBeenCalled();
  });
});

describe("resendSignupCode(コードの再送)", () => {
  const token = "t".repeat(64);

  it("仮登録がなければ not_found", async () => {
    pendings.findPendingSignupByToken.mockResolvedValue(null);
    expect(await resendSignupCode(token)).toEqual({ ok: false, reason: "not_found" });
  });

  it("前に送ってから60秒たっていなければ too_soon で、あと何秒かを返す", async () => {
    pendings.findPendingSignupByToken.mockResolvedValue(
      pending({ lastSentAt: new Date(Date.now() - 20 * 1000) }),
    );

    const result = await resendSignupCode(token);
    expect(result).toMatchObject({ ok: false, reason: "too_soon" });
    if (!result.ok && result.reason === "too_soon") {
      expect(result.retryAfterSeconds).toBeGreaterThanOrEqual(39);
      expect(result.retryAfterSeconds).toBeLessThanOrEqual(40);
    }
    expect(mail).not.toHaveBeenCalled();
  });

  it("新しいコードに差し替えて(回数は0に戻す)、メールを送る", async () => {
    pendings.findPendingSignupByToken.mockResolvedValue(pending({ attempts: MAX_CODE_ATTEMPTS }));

    expect(await resendSignupCode(token)).toEqual({ ok: true });
    const code = /認証コード: (\d{6})/.exec(mail.mock.calls[0]![0].text)?.[1];
    expect(pendings.replaceCode).toHaveBeenCalledWith(
      7n,
      expect.objectContaining({ codeHash: sha256(code!) }),
    );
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
