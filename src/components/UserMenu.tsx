"use client";

import { useState } from "react";
import Link from "next/link";
import { logoutAction } from "@/app/logout/actions";

export default function UserMenu({ username }: { username: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          background: "#e8d9ee",
          border: "none",
          cursor: "pointer",
          fontSize: 16,
        }}
      >
        {username.charAt(0)}
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "110%",
            background: "white",
            border: "1px solid #ccc",
            borderRadius: 8,
            minWidth: 160,
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            overflow: "hidden",
          }}
        >
          <Link
            href="/mypage"
            onClick={() => setIsOpen(false)}
            style={{ display: "block", padding: "10px 16px", textDecoration: "none", color: "inherit" }}
          >
            マイページ
          </Link>
          <Link
            href="/groups"
            onClick={() => setIsOpen(false)}
            style={{ display: "block", padding: "10px 16px", textDecoration: "none", color: "inherit" }}
          >
            グループ一覧
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                padding: "10px 16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "red",
                fontSize: 14,
              }}
            >
              ログアウト
            </button>
          </form>
        </div>
      )}
    </div>
  );
}