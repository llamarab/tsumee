"use client";

import { useState } from "react";
import Link from "next/link";
import { goToInviteCode } from "@/app/home/actions";
import { useClickOutside } from "@/hooks/useClickOutside";

export default function AddGroupMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useClickOutside<HTMLDivElement>(() => setIsOpen(false));

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="グループを追加"
        className="w-6 h-6 rounded-full border border-[#ccc] bg-white cursor-pointer text-sm leading-none"
      >
        +
      </button>

      {isOpen && (
        <div className="absolute right-0 top-[110%] bg-white border border-[#ccc] rounded-lg min-w-[220px] shadow-[0_2px_8px_rgba(0,0,0,0.1)] p-3 z-10">
          <Link
            href="/groups/new"
            onClick={() => setIsOpen(false)}
            className="block py-2 no-underline text-inherit text-sm border-b border-[#eee]"
          >
            グループを作成する
          </Link>

          <form action={goToInviteCode} className="mt-2">
            <label htmlFor="code" className="text-xs text-[#666]">
              招待コードで参加
            </label>
            <input
              type="text"
              id="code"
              name="code"
              placeholder="招待コードを入力"
              className="w-full mt-1 box-border"
            />
            <button type="submit" className="mt-1.5 w-full">
              参加する
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
