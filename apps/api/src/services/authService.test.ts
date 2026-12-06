import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMail } from "../mailer";
import * as pendingLoginRepository from "../repositories/pendingLoginRepository";
import * as sessionRepository from "../repositories/sessionRepository";
import * as userRepository from "../repositories/userRepository";
import {
  chooseUsername,
  findPendingLogin,
  findUserBySession,
  loginWithGoogle,
  MAX_CODE_ATTEMPTS,
  requestLoginCode,
  resendLoginCode,
  verifyLoginCode,
} from "./authService";

// Repository とメールを偽物に差し替えて、DB を使わずにルールだけを確かめる
vi.mock("../mailer");
vi.mock("../repositories/pendingLoginRepository");
vi.mock("../repositories/sessionRepository");
vi.mock("../repositories/userRepository");
// トランザクションは、DB を使わずに渡された処理をそのまま動かす
vi.mock("../repositories/db", () => ({
  runInTransaction: (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
}));

const users = vi.mocked(userRepository);
const sessions = vi.mocked(sessionRepository);
const pendings = vi.mocked(pendingLoginRepository);
const mail = vi.mocked(sendMail);

type User = NonNullable<Awaited<ReturnType<typeof userRepository.findUserByEmail>>>;
type Pending = NonNullable<
  Awaited<ReturnType<typeof pendingLoginRepository.findPendingLoginByToken>>
>;
type Session = NonNullable<Awaited<ReturnType<typeof sessionRepository.findSessionWithUser>>>;

const user = { id: 1n, email: "a@example.com", googleSub: null } as User;
const TOKEN = "t".repeat(64);
const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  vi.resetAllMocks();
});

const sha256 = (text: string) => crypto.createHash("sha256").update(text).digest("hex");

/** コードの入力待ちの手続き(コードは 123456、10分後まで有効、まだ間違えていない、2分前に送った) */
function pending(overrides: Partial<Pending> = {}): Pending {
  return {
    id: 7n,
    token: TOKEN,
    email: "a@example.com",
    googleSub: null,
    suggestedName: null,
    codeHash: sha256("123456"),
    attempts: 0,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    lastSentAt: new Date(Date.now() - 2 * 60 * 1000),
    verifiedAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}

/** ユーザー名の入力待ちの手続き(メールアドレスの確認が済んでいる) */
function verifiedPending(overrides: Partial<Pending> = {}): Pending {
  return pending({ codeHash: null, verifiedAt: new Date(), ...overrides });
}

describe("requestLoginCode(コードを送る)", () => {
  it("古い手続きを消して作り直し、6桁のコードを送る。DB にはコードのハッシュを入れる", async () => {
    const result = await requestLoginCode("a@example.com");

    expect(result).toEqual({ ok: true, token: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(pendings.deletePendingLoginsByEmail).toHaveBeenCalledWith("a@example.com");
    const code = /認証コード: (\d{6})/.exec(mail.mock.calls[0]![0].text)?.[1];
    expect(code).toBeDefined();
    expect(pendings.createPendingLogin).toHaveBeenCalledWith(
      expect.objectContaining({ email: "a@example.com", codeHash: sha256(code!) }),
    );
  });

  it("登録済みかどうかで、することは変わらない(ユーザーを探さない)", async () => {
    await requestLoginCode("a@example.com");
    expect(users.findUserByEmail).not.toHaveBeenCalled();
  });

  it("メールを送れなければ mail_failed で、手続きを消す", async () => {
    mail.mockRejectedValue(new Error("SMTP down"));

    const result = await requestLoginCode("a@example.com");

    expect(result).toMatchObject({ ok: false, reason: "mail_failed" });
    expect(pendings.deletePendingLoginsByEmail).toHaveBeenCalledTimes(2);
  });
});

describe("findPendingLogin(次の画面に出す中身)", () => {
  it("コードの入力待ちなら step=code", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(pending());
    expect(await findPendingLogin(TOKEN)).toEqual({
      email: "a@example.com",
      step: "code",
      suggestedName: null,
    });
  });

  it("ユーザー名の入力待ちなら step=username。期限切れなら null", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(verifiedPending({ suggestedName: "太郎" }));
    expect(await findPendingLogin(TOKEN)).toMatchObject({
      step: "username",
      suggestedName: "太郎",
    });

    pendings.findPendingLoginByToken.mockResolvedValue(
      verifiedPending({ expiresAt: new Date(Date.now() - 1000) }),
    );
    expect(await findPendingLogin(TOKEN)).toBeNull();
  });
});

describe("verifyLoginCode(コードを確かめる)", () => {
  const input = { token: TOKEN, code: "123456" };

  it("手続きがない・コードの確認が済んでいるなら not_found", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(null);
    expect(await verifyLoginCode(input)).toEqual({ ok: false, reason: "not_found" });

    pendings.findPendingLoginByToken.mockResolvedValue(verifiedPending());
    expect(await verifyLoginCode(input)).toEqual({ ok: false, reason: "not_found" });
  });

  it("期限切れなら expired", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(
      pending({ expiresAt: new Date(Date.now() - 1000) }),
    );
    expect(await verifyLoginCode(input)).toEqual({ ok: false, reason: "expired" });
  });

  it("コードが違えば invalid_code で、間違えた回数を増やす", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(pending());

    expect(await verifyLoginCode({ ...input, code: "000000" })).toEqual({
      ok: false,
      reason: "invalid_code",
    });
    expect(pendings.incrementAttempts).toHaveBeenCalledWith(7n);
  });

  it(`${MAX_CODE_ATTEMPTS}回目に間違えたら、too_many_attempts を返す`, async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(
      pending({ attempts: MAX_CODE_ATTEMPTS - 1 }),
    );
    expect(await verifyLoginCode({ ...input, code: "000000" })).toEqual({
      ok: false,
      reason: "too_many_attempts",
    });
  });

  it("登録済みの人なら、30日後に切れるセッションを作ってログインし、手続きを消す", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(pending());
    users.findUserByEmail.mockResolvedValue(user);

    const result = await verifyLoginCode(input);

    expect(result).toMatchObject({ ok: true, result: { status: "logged_in", userId: 1n } });
    const [token, userId, expiresAt] = sessions.createSession.mock.calls[0]!;
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(userId).toBe(1n);
    expect(expiresAt.getTime() - Date.now()).toBeGreaterThan(29 * DAY);
    expect(pendings.deletePendingLoginsByEmail).toHaveBeenCalledWith("a@example.com");
  });

  it("初めての人なら、確認済みにしてユーザー名の入力へ(まだユーザーもセッションも作らない)", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(pending());
    users.findUserByEmail.mockResolvedValue(null);

    const result = await verifyLoginCode(input);

    expect(result).toEqual({
      ok: true,
      result: { status: "needs_username", loginToken: TOKEN },
    });
    expect(pendings.markVerified).toHaveBeenCalledWith(7n, expect.any(Object));
    expect(users.createUser).not.toHaveBeenCalled();
    expect(sessions.createSession).not.toHaveBeenCalled();
  });
});

describe("resendLoginCode(コードの再送)", () => {
  it("手続きがない・コードの確認が済んでいるなら not_found", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(verifiedPending());
    expect(await resendLoginCode(TOKEN)).toEqual({ ok: false, reason: "not_found" });
  });

  it("前に送ってから60秒たっていなければ too_soon で、あと何秒かを返す", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(
      pending({ lastSentAt: new Date(Date.now() - 20 * 1000) }),
    );

    const result = await resendLoginCode(TOKEN);

    expect(result).toMatchObject({ ok: false, reason: "too_soon" });
    expect(mail).not.toHaveBeenCalled();
  });

  it("新しいコードに差し替えて(回数は0に戻す)、メールを送る", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(pending());

    expect(await resendLoginCode(TOKEN)).toEqual({ ok: true });
    expect(pendings.replaceCode).toHaveBeenCalledWith(7n, expect.any(Object));
    expect(mail).toHaveBeenCalledTimes(1);
  });
});

describe("chooseUsername(初めての人がユーザー名を決める)", () => {
  const input = { token: TOKEN, username: "太郎" };

  it("コードの確認が済んでいなければ not_found、期限切れなら expired", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(pending());
    expect(await chooseUsername(input)).toEqual({ ok: false, reason: "not_found" });

    pendings.findPendingLoginByToken.mockResolvedValue(
      verifiedPending({ expiresAt: new Date(Date.now() - 1000) }),
    );
    expect(await chooseUsername(input)).toEqual({ ok: false, reason: "expired" });
  });

  it("ユーザーを作って手続きを消し、ログインする(Google の人なら番号も入れる)", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(verifiedPending({ googleSub: "g-1" }));
    users.findUserByEmail.mockResolvedValue(null);
    users.createUser.mockResolvedValue({ ...user, id: 5n });

    const result = await chooseUsername(input);

    expect(result).toMatchObject({ ok: true, userId: 5n });
    expect(users.createUser).toHaveBeenCalledWith(
      { username: "太郎", email: "a@example.com", googleSub: "g-1" },
      "tx",
    );
    expect(pendings.deletePendingLogin).toHaveBeenCalledWith(7n, "tx");
    expect(sessions.createSession).toHaveBeenCalledWith(expect.any(String), 5n, expect.any(Date));
  });

  it("確認している間に同じメールアドレスで登録されていたら email_taken", async () => {
    pendings.findPendingLoginByToken.mockResolvedValue(verifiedPending());
    users.findUserByEmail.mockResolvedValue(user);

    expect(await chooseUsername(input)).toEqual({ ok: false, reason: "email_taken" });
    expect(users.createUser).not.toHaveBeenCalled();
  });
});

describe("loginWithGoogle(Google でログイン)", () => {
  const profile = { sub: "g-1", email: "a@example.com", emailVerified: true, name: "山田 太郎" };

  it("Google がメールアドレスを確認していなければ email_not_verified", async () => {
    expect(await loginWithGoogle({ ...profile, emailVerified: false })).toEqual({
      ok: false,
      reason: "email_not_verified",
    });
  });

  it("同じ Google のアカウントで登録済みなら、そのままログイン", async () => {
    users.findUserByGoogleSub.mockResolvedValue({ ...user, googleSub: "g-1" });

    const result = await loginWithGoogle(profile);

    expect(result).toMatchObject({ ok: true, result: { status: "logged_in", userId: 1n } });
    expect(users.linkGoogleSub).not.toHaveBeenCalled();
  });

  it("同じメールアドレスで登録済み(メールで登録した人)なら、Google を結び付けてログイン", async () => {
    users.findUserByGoogleSub.mockResolvedValue(null);
    users.findUserByEmail.mockResolvedValue(user);

    const result = await loginWithGoogle(profile);

    expect(result).toMatchObject({ ok: true, result: { status: "logged_in" } });
    expect(users.linkGoogleSub).toHaveBeenCalledWith(1n, "g-1");
  });

  it("同じメールアドレスの人が、別の Google のアカウントを結び付けていたら google_mismatch", async () => {
    users.findUserByGoogleSub.mockResolvedValue(null);
    users.findUserByEmail.mockResolvedValue({ ...user, googleSub: "g-other" });

    expect(await loginWithGoogle(profile)).toEqual({ ok: false, reason: "google_mismatch" });
    expect(sessions.createSession).not.toHaveBeenCalled();
  });

  it("初めての人なら、確認済みの手続きを作ってユーザー名の入力へ(Google の名前を候補にする)", async () => {
    users.findUserByGoogleSub.mockResolvedValue(null);
    users.findUserByEmail.mockResolvedValue(null);

    const result = await loginWithGoogle(profile);

    expect(result).toMatchObject({ ok: true, result: { status: "needs_username" } });
    expect(pendings.createPendingLogin).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "a@example.com",
        googleSub: "g-1",
        suggestedName: "山田 太郎",
        verifiedAt: expect.any(Date),
      }),
    );
    expect(sessions.createSession).not.toHaveBeenCalled();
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
