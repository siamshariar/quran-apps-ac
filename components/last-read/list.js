import { useContext } from "react";
import { PinContext } from "../../contexts/PinContext";
import { SettingsContext } from "../../contexts/SettingsContext";
import { useRouter } from "next/router";
import AutoStoriesIcon from "../icons/AutoStories";
import styles from "../bookmark/list.module.scss";
import { t, getFirstAvailableTranslation } from "../../lib/config";

function formatToEnglishName(name) {
  return name
    .replace(/(chương|chuong|surah|surat|chapter|āl|'imran|‘imrān)\s*/gi, '')
    .replace(/[āăâáàä]/gi, 'a')
    .replace(/[éèêëē]/gi, 'e')
    .replace(/[īîïíì]/gi, 'i')
    .replace(/[ōôöóò]/gi, 'o')
    .replace(/[ūûüúù]/gi, 'u')
    .replace(/[‘’'",.]/g, '')
    .replace(/\s+/g, '-') 
    .replace(/-{2,}/g, '-') 
    .replace(/^-+/, '') 
    .replace(/-+$/, '') 
    .toLowerCase()
    .trim();
}

export default function LastReadList({ controller }) {
  const { lastRead } = useContext(PinContext);
  const { verseMode, translation } = useContext(SettingsContext);
  const router = useRouter();

  const handleClick = (e, slug, verse) => {
    e.preventDefault();
    const englishSlug = formatToEnglishName(slug).replace(/\s+/g, '-').toLowerCase();
    
    // Build URL with translation if it's not the default
    let href;
    if (translation && typeof window !== 'undefined') {
      const path = window.location.pathname;
      const hasTranslationInUrl = path.split('/').length > 2 && !path.startsWith('/chapters/');
      
      if (hasTranslationInUrl) {
        // Currently on a translation-specific URL, maintain it
        const currentTranslation = path.split('/')[1];
        href = `/${currentTranslation}/chapters/${englishSlug}#verse-${verse}`;
      } else {
        // Check if current translation needs URL prefix
        const firstAvailable = getFirstAvailableTranslation?.() || 'vietnamese_hassan';
        if (translation !== firstAvailable) {
          href = `/${translation}/chapters/${englishSlug}#verse-${verse}`;
        } else {
          href = `/chapters/${englishSlug}#verse-${verse}`;
        }
      }
    } else {
      href = `/chapters/${englishSlug}#verse-${verse}`;
    }
    
    // Close sidenav first
    controller(false)(e);
    
    // Navigate with proper options
    setTimeout(() => {
      router.push(href, undefined, { 
        shallow: false,
        scroll: false 
      }).then(() => {
        // After navigation, wait for DOM to be ready then scroll to verse and center it
        const scrollToVerse = () => {
          const element = document.getElementById(`verse-${verse}`);
          if (element) {
            // Calculate the position to center the verse
            const elementRect = element.getBoundingClientRect();
            const absoluteElementTop = elementRect.top + window.pageYOffset;
            const viewportHeight = window.innerHeight;
            const elementHeight = elementRect.height;
            
            // Center the element: scroll to element top minus half viewport height plus half element height
            const targetScrollTop = absoluteElementTop - (viewportHeight / 2) + (elementHeight / 2);
            
            window.scrollTo({
              top: Math.max(0, targetScrollTop), // Ensure we don't scroll to negative position
              behavior: 'smooth'
            });
          } else {
            // If element not found, try again after a short delay
            setTimeout(scrollToVerse, 100);
          }
        };
        
        // Initial delay for DOM rendering
        setTimeout(scrollToVerse, 400);
      });
    }, 150);
  };

  const formatDate = (date) => {
    const lastReadDate = new Date(date);
    const currentDate = new Date();
    const lastReadDay = lastReadDate.getDate();
    const currentDay = currentDate.getDate();

    let options, formatted;

    if (lastReadDay == currentDay) {
      options = {
        hour: "numeric",
        minute: "numeric",
        hour12: true,
      };
    } else {
      options = {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour12: true,
      };
    }
    formatted = lastReadDate.toLocaleString("en-US", options);
    return formatted;
  };

  return (
    <div className={styles.content}>
      <div className={styles.lists}>
        {lastRead &&
          lastRead.length > 0 &&
          lastRead.map((item) => (
            <div key={item.chapter} className={styles.item}>
              <div
                className={styles.link}
                onClick={(e) => handleClick(e, item.slug, item.verse)}
              >
                <div className={styles.left}>
                  <span className={styles.icon}>
                    <AutoStoriesIcon />
                  </span>
                  <span className={styles.desc}>
                    <span>{item.name}</span>
                    <span>Verse No: {item.verse}</span>
                  </span>
                </div>

                <div className={styles.right}>
                  <span className={styles.time}>{formatDate(item.date)}</span>
                </div>
              </div>
            </div>
          ))}
      </div>

      {lastRead && lastRead.length == 0 && (
        <h2 className={styles.no_record}>{t("No records found")}</h2>
      )}
    </div>
  );
}
