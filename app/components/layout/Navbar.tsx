"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { BackButton } from '@/app/components/common/BackButton';
import { MovieSearchBox } from '@/app/components/common/MovieSearchBox';
import styles from "./Navbar.module.css";

export function Navbar() {
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
        setVisible(false);
      } else {
        setVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isSubPage = Boolean(pathname && pathname !== '/');

  return (
    <nav className={`${styles.navbar} ${visible ? styles.visible : styles.hidden}`}>
      <div className={styles.container}>
        <div className={styles.leftGroup}>
          {isSubPage && <BackButton />}
          <Link href="/" className={styles.logo}>
            <span className={styles.logoIcon}>Brew</span>
            <span className={styles.logoText}>AI Movie Insights</span>
          </Link>
        </div>

        <div className={styles.rightGroup}>
          {isSubPage && (
            <MovieSearchBox
              containerClassName={styles.searchContainer}
              formClassName={styles.searchForm}
              inputClassName={styles.searchInput}
              buttonClassName={styles.searchBtn}
              resetToken={`${pathname}:${visible}`}
            />
          )}
          <Link href="/wishlist" className={styles.searchBtn} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap' }}>
            My wishlist
          </Link>
        </div>
      </div>
    </nav>
  );
}