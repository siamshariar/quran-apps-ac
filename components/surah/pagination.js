import { server } from '../../lib/config'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Tooltip from '@mui/material/Tooltip';
import NavigateBefore from '../icons/NavigateBefore'
import NavigateNext from '../icons/NavigateNext'
import KeyboardDoubleArrowDownIcon from '../icons/KeyboardDoubleArrowDown'
import styles from './pagination.module.scss'

export default function Pagination({ prev, next, contentType, chapterSlug, verseNo, translation }) {
    const router = useRouter()

    const handleNavigation = (e, link) => {
        e.preventDefault()
        
        // Dispatch event to scroll to top and show loading
        document.dispatchEvent(new CustomEvent('scrollToTop', {
            detail: { shouldScrollToTop: true }
        }))
        
        // Navigate to the new chapter
        router.push(link)
    }

    return (
        <div className={styles.wrapper}>

            {contentType && contentType === "chapter" && (
                <div className={styles.prev}>
                    {prev !== null && (
                        <a 
                            href={prev.link} 
                            className={styles.link}
                            onClick={(e) => handleNavigation(e, prev.link)}
                        >
                            <span className={styles.icon}><NavigateBefore /></span>
                            <span className={styles.text}>{prev.name}</span>
                        </a>
                    )}
                </div>
            )}

            {contentType && contentType === "verse" && (
              <Tooltip
                title="Read Full Chapter"
                arrow
                placement="top"
                disableFocusListener={true}
              >
                <div className={styles.center}>
                    <Link href={`${server}/chapters/${chapterSlug}#verse-${verseNo}`} legacyBehavior>
                        <a className={styles.link}>
                            <span className={styles.icon}>
                              <KeyboardDoubleArrowDownIcon />
                            </span>
                        </a>
                    </Link>
                </div>
              </Tooltip>
            )}

            {contentType && contentType === "chapter" && (
                <div className={styles.next}>
                    {next !== null && (
                        <a 
                            href={next.link} 
                            className={styles.link}
                            onClick={(e) => handleNavigation(e, next.link)}
                        >
                            <span className={styles.text}>{next.name}</span>
                            <span className={styles.icon}><NavigateNext /></span>
                        </a>
                    )}
                </div>
            )}

        </div>
    )
}