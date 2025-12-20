import { useState, useRef, useContext } from 'react'
import { useRouter } from 'next/router'
import { SettingsContext } from '../../../contexts/SettingsContext'
import Scrollbar from '../../core/scrollbar'
import CloseIcon from '../../icons/Close'
import SearchIcon from '../../icons/Search'
import styles from './chapter-list.module.scss'
import { t, buildChapterUrl } from '../../../lib/config'

export default function ChapterList({ chapterList, open, controller, chapter }) {
  const router = useRouter()
  const { verseMode, translation } = useContext(SettingsContext)

  const [chapters, setChapters] = useState(chapterList || [])
  
	const filterChapters = search => {

    if (!chapterList) return;
    const filtered = chapterList.filter(chapter => {
      return (chapter.name.toLowerCase().includes(search.toLowerCase()) || 
             chapter.chapterNo.toString().includes(search))
    })
    setChapters(filtered)
  }

    const input = useRef(null)
    const [searchOpen, setSearchOpen] = useState(false)

    const handleSearchOpen = open => event => {
		if (event.type === 'keydown' && (event.key === 'Tab' || event.key === 'Shift')) {
			return
		}
        if (open) {
            input.current.focus()
        }
        else {
            setChapters(chapterList || [])
            input.current.value = ''
        }
		setSearchOpen(open)
	}
  const getChapterLink = (chapterSlug) => {
    return buildChapterUrl(translation, chapterSlug)
	}

	return (
        <Scrollbar className={open ? `${styles.sidenav} ${styles.open}` : styles.sidenav}>
            <div className={styles.wrapper}>
                <div className={styles.top}>
                    <div className={styles.left}>
                        <div className={styles.title}>
                            <h2>{t('Chapters')}</h2>
                        </div>
                    </div>

                    <div className={styles.right}>
                        <span
                            className={styles.icon}
                            onClick={handleSearchOpen(true)}
                        >
                            <SearchIcon />
                        </span>
                        <span
                            className={styles.icon}
                            onClick={controller(false)}
                        >
                            <CloseIcon />
                        </span>
                    </div>

                    <div className={searchOpen ? `${styles.search} ${styles.open}` : styles.search}>
                        <input
                            type="text"
                            name="chapter-search"
                            placeholder={t('Search Chapter')}
                            onChange={e => filterChapters(e.target.value)}
                            ref={input}
                        />
                        <span onClick={handleSearchOpen(false)}>
                            <CloseIcon />
                        </span>
                    </div>
                </div>

                <div className={styles.lists}>
                {chapters.map(chapterItem => {
                    const chapterUrl = getChapterLink(chapterItem.slug)
                    
                    const handleChapterClick = (e) => {
                        e.preventDefault()
                        
                        // Close sidenav first
                        controller(false)(e)
                        
                        // Navigate with client-side routing
                        setTimeout(() => {
                            router.push(chapterUrl, undefined, {
                                shallow: false,
                                scroll: true
                            })
                        }, 100)
                    }
                    
                    return (
                        <div
                            key={chapterItem.chapterNo}
                            className={styles.list}
                            onClick={handleChapterClick}
                            style={{ cursor: 'pointer' }}
                        >
                            <span className={styles.number}>{chapterItem.chapterNo}</span>

                            <div className={styles.name}>
                                <span>{chapterItem.name}</span>
                                <span>{chapterItem.meaning}</span>
                            </div>
                        </div>
                    )
                })}
                </div>
            </div>
        </Scrollbar>
	)
}
