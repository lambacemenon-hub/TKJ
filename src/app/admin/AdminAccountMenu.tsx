"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import styles from "./AdminAccountMenu.module.css";

type AdminAccountMenuProps = {
  onLogout: () => void;
};

export function AdminAccountMenu({ onLogout }: AdminAccountMenuProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        if (menuRef.current) {
          menuRef.current.open = false;
        }
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuRef.current?.open) {
        menuRef.current.open = false;
        menuRef.current.querySelector("summary")?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <details ref={menuRef} className={styles.menu}>
      <summary className={styles.trigger} aria-label="Menu akun Administrator">
        <span className={styles.avatar} aria-hidden="true">
          AD
        </span>
        <span className={styles.profileText}>
          <strong>Administrator</strong>
          <small>Admin Portal</small>
        </span>
        <ChevronDown
          aria-hidden="true"
          size={16}
          className={styles.chevron}
        />
      </summary>
      <div className={styles.dropdown}>
        <Link
          href="/admin/settings"
          className={styles.settingsLink}
          onClick={(event) => {
            event.preventDefault();
            if (menuRef.current) {
              menuRef.current.open = false;
            }
            router.push("/admin/settings");
          }}
        >
          <Settings aria-hidden="true" size={17} />
          <span>Pengaturan</span>
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className={styles.logoutButton}
        >
          <LogOut aria-hidden="true" size={17} />
          <span>Keluar</span>
        </button>
      </div>
    </details>
  );
}
