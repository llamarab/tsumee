import { beforeEach, describe, expect, it, vi } from "vitest";
import { runInTransaction } from "../repositories/db";
import * as membershipRepository from "../repositories/membershipRepository";
import * as postRepository from "../repositories/postRepository";
import {
  createPost,
  deletePost,
  getPostDetail,
  removePostFromGroups,
  updatePost,
  updateVisibility,
} from "./postService";

// Repository を偽物に差し替えて、DB を使わずに投稿のルールだけを確かめる
vi.mock("../repositories/db");
vi.mock("../repositories/membershipRepository");
vi.mock("../repositories/postRepository");

const posts = vi.mocked(postRepository);
const members = vi.mocked(membershipRepository);
const transaction = vi.mocked(runInTransaction);

const AUTHOR = 1n;
const OTHER = 2n;
const UUID = "00000000-0000-4000-8000-000000000000";

type Post = NonNullable<Awaited<ReturnType<typeof postRepository.findPostByUuid>>>;
type PostWithDetails = NonNullable<Awaited<ReturnType<typeof postRepository.findPostWithDetails>>>;

// テスト用の投稿(AUTHOR の投稿)
function makePost(): Post {
  return { id: 100n, uuid: UUID, authorId: AUTHOR, title: "題", body: "本文" } as Post;
}

// テスト用の投稿(投稿者の名前と、載っているグループつき)
function makePostWithGroups(groupIds: bigint[]): PostWithDetails {
  return {
    ...makePost(),
    author: { username: "作者" },
    postGroups: groupIds.map((groupId) => ({ groupId })),
  } as PostWithDetails;
}

beforeEach(() => {
  vi.resetAllMocks();
  // トランザクションは、渡された処理をそのまま動かすだけにする
  transaction.mockImplementation((fn) => fn("tx" as never));
});

describe("getPostDetail", () => {
  it("投稿がなければ not_found", async () => {
    posts.findPostWithDetails.mockResolvedValue(null);
    expect(await getPostDetail(UUID, OTHER)).toEqual({ ok: false, reason: "not_found" });
  });

  it("非公開の投稿(どのグループにも載っていない)は、投稿者以外には not_found", async () => {
    posts.findPostWithDetails.mockResolvedValue(makePostWithGroups([]));
    expect(await getPostDetail(UUID, OTHER)).toEqual({ ok: false, reason: "not_found" });
  });

  it("非公開の投稿でも、投稿者なら見られる", async () => {
    posts.findPostWithDetails.mockResolvedValue(makePostWithGroups([]));
    const result = await getPostDetail(UUID, AUTHOR);
    expect(result.ok && result.post.isAuthor).toBe(true);
  });

  it("載っているグループのメンバーでなければ not_found", async () => {
    posts.findPostWithDetails.mockResolvedValue(makePostWithGroups([10n]));
    members.isMemberOfAny.mockResolvedValue(false);
    expect(await getPostDetail(UUID, OTHER)).toEqual({ ok: false, reason: "not_found" });
  });

  it("メンバーなら見られて、自分が管理者のグループが返る", async () => {
    posts.findPostWithDetails.mockResolvedValue(makePostWithGroups([10n, 20n]));
    members.isMemberOfAny.mockResolvedValue(true);
    members.listAdminGroupsForPost.mockResolvedValue([{ id: 10n, name: "A" }]);

    const result = await getPostDetail(UUID, OTHER);
    expect(result.ok && result.post.isAuthor).toBe(false);
    expect(result.ok && result.post.adminGroups).toEqual([{ id: 10n, name: "A" }]);
  });
});

describe("createPost", () => {
  it("参加していないグループを選んでいれば not_member で、何も書き込まない", async () => {
    members.countJoinedGroups.mockResolvedValue(1);

    const result = await createPost(AUTHOR, { title: "題", body: "本文", groupIds: [10, 20] });
    expect(result).toEqual({ ok: false, reason: "not_member" });
    expect(posts.createPost).not.toHaveBeenCalled();
  });

  it("投稿を作って、選んだグループに載せる(同じトランザクションで)", async () => {
    members.countJoinedGroups.mockResolvedValue(2);
    posts.createPost.mockResolvedValue(makePost());

    const result = await createPost(AUTHOR, { title: "題", body: "本文", groupIds: [10, 20] });
    expect(result).toEqual({ ok: true, uuid: UUID });
    expect(posts.linkPostToGroups).toHaveBeenCalledWith(100n, [10, 20], "tx");
  });

  it("投稿先を選ばなければ、メンバーかどうか調べずに非公開の投稿として作る", async () => {
    posts.createPost.mockResolvedValue(makePost());

    expect(await createPost(AUTHOR, { title: "題", body: "本文", groupIds: [] })).toEqual({
      ok: true,
      uuid: UUID,
    });
    expect(members.countJoinedGroups).not.toHaveBeenCalled();
  });
});

describe("updatePost", () => {
  it("投稿者でなければ forbidden で、書き換えない", async () => {
    posts.findPostByUuid.mockResolvedValue(makePost());

    expect(await updatePost(UUID, OTHER, { title: "新", body: "新" })).toEqual({
      ok: false,
      reason: "forbidden",
    });
    expect(posts.updatePost).not.toHaveBeenCalled();
  });
});

describe("updateVisibility", () => {
  it("今の紐付けとの差分だけを追加・解除する", async () => {
    posts.findPostWithDetails.mockResolvedValue(makePostWithGroups([10n, 20n]));
    members.countJoinedGroups.mockResolvedValue(2);

    expect(await updateVisibility(UUID, AUTHOR, [20, 30])).toEqual({ ok: true });
    expect(posts.unlinkPostFromGroups).toHaveBeenCalledWith(100n, [10], "tx");
    expect(posts.linkPostToGroups).toHaveBeenCalledWith(100n, [30], "tx");
  });

  it("投稿者でなければ forbidden", async () => {
    posts.findPostWithDetails.mockResolvedValue(makePostWithGroups([10n]));
    expect(await updateVisibility(UUID, OTHER, [])).toEqual({ ok: false, reason: "forbidden" });
  });
});

describe("deletePost", () => {
  it("投稿者でなければ forbidden で、消さない", async () => {
    posts.findPostByUuid.mockResolvedValue(makePost());

    expect(await deletePost(UUID, OTHER)).toEqual({ ok: false, reason: "forbidden" });
    expect(posts.deletePost).not.toHaveBeenCalled();
  });

  it("投稿者なら、グループとの紐付けを外してから投稿を消す", async () => {
    posts.findPostByUuid.mockResolvedValue(makePost());

    expect(await deletePost(UUID, AUTHOR)).toEqual({ ok: true });
    expect(posts.unlinkPostFromAllGroups).toHaveBeenCalledWith(100n, "tx");
    expect(posts.deletePost).toHaveBeenCalledWith(UUID, "tx");
  });
});

describe("removePostFromGroups", () => {
  it("自分の投稿なら own_post", async () => {
    posts.findPostByUuid.mockResolvedValue(makePost());
    expect(await removePostFromGroups(UUID, AUTHOR, [10])).toEqual({
      ok: false,
      reason: "own_post",
    });
  });

  it("外すグループを選んでいなければ no_groups", async () => {
    posts.findPostByUuid.mockResolvedValue(makePost());
    expect(await removePostFromGroups(UUID, OTHER, [])).toEqual({
      ok: false,
      reason: "no_groups",
    });
  });

  it("管理者でないグループが混ざっていれば forbidden で、何も外さない", async () => {
    posts.findPostByUuid.mockResolvedValue(makePost());
    members.listAdminGroupsForPost.mockResolvedValue([{ id: 10n, name: "A" }]);

    expect(await removePostFromGroups(UUID, OTHER, [10, 20])).toEqual({
      ok: false,
      reason: "forbidden",
    });
    expect(posts.unlinkPostFromGroups).not.toHaveBeenCalled();
  });

  it("管理者のグループだけなら外して、外したグループを返す", async () => {
    posts.findPostByUuid.mockResolvedValue(makePost());
    members.listAdminGroupsForPost.mockResolvedValue([
      { id: 10n, name: "A" },
      { id: 20n, name: "B" },
    ]);

    expect(await removePostFromGroups(UUID, OTHER, [20])).toEqual({ ok: true, groupIds: [20] });
    expect(posts.unlinkPostFromGroups).toHaveBeenCalledWith(100n, [20]);
  });
});
