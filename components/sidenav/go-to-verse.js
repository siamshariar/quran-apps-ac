import { useState, useContext } from 'react'
import { useRouter } from 'next/router'
import { SettingsContext } from '../../contexts/SettingsContext'
import Drawer from '@mui/material/Drawer'
import Select from '@mui/material/Select'
import Button from '@mui/material/Button'
// import Loader from '../core/loader'
import CloseIcon from '../icons/Close'
import SendIcon from '../icons/Send'
import styles from './go-to-verse.module.scss'
import css from './style.module.scss'

export default function GoToVerse({ open, controller, chapters }) {
  const { verseMode, translation } = useContext(SettingsContext)
  const router = useRouter()

    const [chapterNumber, setChapterNumber] = useState(1)
    const [numberOfVerses, setNumberOfVerses] = useState(7)
    const [verseNumber, setVerseNumber] = useState(1)

    const handleChapterChange = event => {
        setChapterNumber(event.target.value)
        setNumberOfVerses(chapters[event.target.value - 1].totalVerse)
        setVerseNumber(1)
    }

    const handleVerseChange = event => {
        setVerseNumber(event.target.value)
    }

    const handleGoToVerse = (e) => {
        e.preventDefault()
        
        const chapterSlug = chapters[chapterNumber - 1].slug
        
        // Build URL with translation if it's not the default
        let href
        if (translation && typeof window !== 'undefined') {
            const path = window.location.pathname
            const hasTranslationInUrl = path.split('/').length > 2 && !path.startsWith('/chapters/')
            
            if (hasTranslationInUrl) {
                // Currently on a translation-specific URL, maintain it
                const currentTranslation = path.split('/')[1]
                href = `/${currentTranslation}/chapters/${chapterSlug}#verse-${verseNumber}`
            } else {
                href = `/chapters/${chapterSlug}#verse-${verseNumber}`
            }
        } else {
            href = `/chapters/${chapterSlug}#verse-${verseNumber}`
        }
        
        // Close drawer
        controller(false)(e)
        
        // Navigate
        setTimeout(() => {
            router.push(href, undefined, { scroll: false }).then(() => {
                // Wait for page to load, then scroll to center
                let attempts = 0
                const maxAttempts = 30
                
                const scrollToVerse = () => {
                    const element = document.getElementById(`verse-${verseNumber}`)
                    
                    if (element) {
                        requestAnimationFrame(() => {
                            const elementRect = element.getBoundingClientRect()
                            const absoluteElementTop = elementRect.top + window.pageYOffset
                            const viewportHeight = window.innerHeight
                            const elementHeight = elementRect.height
                            const targetScrollTop = absoluteElementTop - (viewportHeight / 2) + (elementHeight / 2)
                            
                            window.scrollTo({
                                top: Math.max(0, targetScrollTop),
                                behavior: 'smooth'
                            })
                        })
                    } else if (attempts < maxAttempts) {
                        attempts++
                        setTimeout(scrollToVerse, 100)
                    }
                }
                
                setTimeout(scrollToVerse, 800)
            })
        }, 200)
    }

    return (
        <Drawer
			anchor="left"
			open={open}
			onClose={controller(false)}
		>
			<div className={css.sidenav}>
				<span
					className={css.close}
					onClick={controller(false)}
				>
					<CloseIcon />
				</span>

                <div className={`${css.title} ${styles.title}`}>
					<h2>Go To Verse</h2>
					<h4>Select chapter and verse</h4>
				</div>

				<div className={styles.wrapper}>

                    {/* <div className={!init ? css.loader : css.none}><Loader /></div> */}

                    <div className={styles.content}>

                        <div className={styles.item}>
                          {chapters &&
                            <Select
                                className={styles.inner}
                                value={chapterNumber}
                                onChange={handleChapterChange}
                                MenuProps={{
                                    classes: {
                                        paper: styles.custom_select
                                    }
                                }}
                            >
                            {chapters && chapters.map(chapter =>
                                <li key={chapter.chapterNo} value={chapter.chapterNo}>
                                    {chapter.chapterNo}. {chapter.name}
                                </li>
                            )}
                            </Select>
                          }
                        </div>

                        <div className={styles.item}>
                          {chapters &&
                            <Select
                                className={styles.inner}
                                value={verseNumber}
                                onChange={handleVerseChange}
                                MenuProps={{
                                    classes: {
                                        paper: styles.custom_select
                                    }
                                }}
                            >
                            {[...Array(numberOfVerses)].map((x, i) =>
                                <li key={i} value={i + 1}>Verse {i + 1}</li>
                            )}
                            </Select>
                          }
                        </div>

                        <Button
                            className={styles.btn}
                            variant="contained"
                            focusRipple={false}
                            endIcon={<SendIcon />}
                            disableElevation
                            onClick={handleGoToVerse}
                        >
                            Go to verse
                        </Button>

                    </div>
				</div>
			</div>
		</Drawer>
    )
}