"use client";

import { useState } from "react";
import Link from "next/link";
import { logoutAction } from "@/app/logout/actions";
import { useClickOutside } from "@/hooks/useClickOutside";

export default function UserMenu({ username }: { username: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useClickOutside<HTMLDivElement>(() => setIsOpen(false));

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-9 h-9 rounded-full bg-[#e8d9ee] border-0 cursor-pointer text-base"
      >
        {username.charAt(0)}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-[110%] bg-white border border-[#ccc] rounded-lg min-w-40 shadow-[0_2px_8px_rgba(0,0,0,0.1)] overflow-hidden z-20">
          <Link
            href="/mypage"
            onClick={() => setIsOpen(false)}
            className="block px-4 py-2.5 no-underline text-inherit"
          >
            マイページ
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="block w-full text-left px-4 py-2.5 bg-transparent border-0 cursor-pointer text-red-600 text-sm"
            >
              ログアウト
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
