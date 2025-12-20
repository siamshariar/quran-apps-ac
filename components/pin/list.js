import { useContext } from "react";
import { PinContext } from "../../contexts/PinContext";
import { SettingsContext } from "../../contexts/SettingsContext";
import { useRouter } from "next/router";
import PinIcon from "../icons/PinOutline";
import { t } from "../../lib/config";
import styles from "../bookmark/list.module.scss";

export default function PinList({ controller }) {
  const { pin } = useContext(PinContext);
  const { verseMode } = useContext(SettingsContext);
  const router = useRouter();

  const handleClick = (e, slug, verse, translationCode) => {
    e.preventDefault();

    // Build URL with translation code if available
    let href;
    if (translationCode) {
      href = `/${translationCode}/chapters/${slug}#verse-${verse}`;
    } else {
      href = `/chapters/${slug}#verse-${verse}`;
    }

    // Close sidenav first
    controller(false)(e);
    
    // Navigate with proper options
    setTimeout(() => {
      router.push(href, undefined, { 
        shallow: false,
        scroll: false 
      }).then(() => {
        // After navigation, scroll to verse and center it
        setTimeout(() => {
          const element = document.getElementById(`verse-${verse}`);
          if (element) {
            const elementRect = element.getBoundingClientRect();
            const absoluteElementTop = elementRect.top + window.pageYOffset;
            const middle = absoluteElementTop - (window.innerHeight / 2) + (elementRect.height / 2);
            window.scrollTo({
              top: middle,
              behavior: 'smooth'
            });
          }
        }, 100);
      });
    }, 100);
  };

  return (
    <div className={styles.content}>
      <div className={styles.lists}>
        {pin &&
          pin.length > 0 &&
          pin.map((item) => (
            <div key={`${item.chapter}-${item.verse}-${item.translationCode || 'default'}`} className={styles.item}>
              <div
                className={styles.link}
                onClick={(e) => handleClick(e, item.slug, item.verse, item.translationCode)}
              >
                <div className={styles.left}>
                  <span className={styles.icon}>
                    <PinIcon />
                  </span>
                  <span className={styles.desc}>
                    <span>{item.name}</span>
                    <span>Verse No: {item.verse}</span>
                  </span>
                </div>
              </div>
            </div>
          ))}
      </div>

      {pin && pin.length == 0 && (
        <h2 className={styles.no_record}>{t("No records found")}</h2>
      )}
    </div>
  );
}
