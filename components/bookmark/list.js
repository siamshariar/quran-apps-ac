import { useState, useContext } from "react";
import { BookmarkContext } from "../../contexts/BookmarkContext";
import { useRouter } from "next/router";
import FolderIcon from "../icons/Folder";
import CloseIcon from "../icons/Close";
import DeleteBookmark from "./delete";
import styles from "./list.module.scss";

export default function BookmarkList({ controller }) {
  const { bookmarks } = useContext(BookmarkContext);
  const router = useRouter();

  const handleClick = (e, href) => {
    e.preventDefault();
    
    // Close sidenav first
    controller(false)(e);
    
    // Use client-side navigation with proper options
    setTimeout(() => {
      router.push(href, undefined, { 
        shallow: false,
        scroll: false 
      }).then(() => {
        // After navigation, wait for DOM to be ready then scroll to verse and center it
        const scrollToVerse = () => {
          const hash = href.split('#')[1];
          if (hash) {
            const element = document.getElementById(hash);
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
          }
        };
        
        // Initial delay for DOM rendering
        setTimeout(scrollToVerse, 400);
      });
    }, 150);
  };

  const [deleteBookmarkOpen, setDeleteBookmarkOpen] = useState(false);
  const [bookmarkKey, setBookmarkKey] = useState("");

  const handleDeleteBookmark = (e, key) => {
    setBookmarkKey(key);
    setDeleteBookmarkOpen(true);
    controller(false)(e);
  };

  const handleBookmarkClose = (open) => (event) => {
    if (
      event.type === "keydown" &&
      (event.key === "Tab" || event.key === "Shift")
    ) {
      return;
    }
    setDeleteBookmarkOpen(open);
  };

  return (
    <>
      <div className={styles.content}>
        <div className={styles.lists}>
          {Object.keys(bookmarks).map((key) => (
            <div key={key} className={styles.item}>
              <div
                className={styles.link}
                onClick={(e) => handleClick(e, `/bookmarks?key=${key}`)}
              >
                <div className={styles.left}>
                  <span className={styles.icon}>
                    <FolderIcon />
                  </span>
                  <span className={styles.desc}>
                    <span>{bookmarks[key]["name"]}</span>
                    <span>{bookmarks[key].entry.length} items</span>
                  </span>
                </div>
              </div>

              {key !== "favorites" && (
                <span
                  className={styles.delete_icon}
                  onClick={(e) => handleDeleteBookmark(e, key)}
                >
                  <CloseIcon />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <DeleteBookmark
        open={deleteBookmarkOpen}
        closer={handleBookmarkClose}
        bookmarkKey={bookmarkKey}
      />
    </>
  );
}
