import { server, config, t, getFirstAvailableTranslation, getAvailableTranslations, translationData, buildChapterUrl, isFirstTranslation } from "../../../lib/config"
import { getChaptersInfo, getChapterDetails, getChapterTransliteration } from "../../../lib/fetch"
import Layout from "../../../components/layouts/layout-chapter"
import Meta from "../../../components/core/meta"
import ChapterContent from "../../../components/layout2/surah/content"
import { useEffect, useState, useRef } from "react"
import { useRouter } from "next/router"

export default function Chapter({
  chapters,
  chapterNo,
  chapterName,
  chapterSlug,
  chapterMp3Url,
  verses: initialVerses,
  allTranslations: initialAllTranslations,
  contentTitle,
  mode,
  loading: initialLoading = false,
  translationCode: initialTranslationCode,
  availableTranslations: initialAvailableTranslations,
}) {
  const router = useRouter()
  const [verses, setVerses] = useState(initialVerses)
  const [allTranslations, setAllTranslations] = useState(initialAllTranslations)
  const [translationCode, setTranslationCode] = useState(initialTranslationCode)
  const [availableTranslations, setAvailableTranslations] = useState(initialAvailableTranslations)
  const [loading, setLoading] = useState(true) // Always start with loading for skeleton
  const [currentSlug, setCurrentSlug] = useState(chapterSlug)
  const [currentChapterNo, setCurrentChapterNo] = useState(chapterNo)
  const [currentChapterName, setCurrentChapterName] = useState(chapterName)
  const [isInitialLoad, setIsInitialLoad] = useState(true)
  const [navigationCount, setNavigationCount] = useState(0)
  const [routerReady, setRouterReady] = useState(false)

  // Ref for timeout cleanup
  const loadingTimeoutRef = useRef(null)
  const dataLoadingTimeoutRef = useRef(null)
  const initialLoadingTimeoutRef = useRef(null)

  // Track router ready state
  useEffect(() => {
    if (router.isReady) {
      setRouterReady(true)
    }
  }, [router.isReady, router.asPath, router.pathname])

  // Listen to route change events
  useEffect(() => {
    const handleRouteChangeStart = (url) => {
      setLoading(true)
    }

    const handleRouteChangeComplete = (url) => {
      // Route change complete
    }

    const handleRouteChangeError = (err, url) => {
      setLoading(false)
    }

    router.events.on('routeChangeStart', handleRouteChangeStart)
    router.events.on('routeChangeComplete', handleRouteChangeComplete)
    router.events.on('routeChangeError', handleRouteChangeError)

    return () => {
      router.events.off('routeChangeStart', handleRouteChangeStart)
      router.events.off('routeChangeComplete', handleRouteChangeComplete)
      router.events.off('routeChangeError', handleRouteChangeError)
    }
  }, [router])

  // Detect when URL changes (using router.asPath for immediate detection)
  useEffect(() => {
    // Clear any existing timeout
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current)
      loadingTimeoutRef.current = null
    }

    const pathMatch = router.asPath.match(/\/chapters\/([^#?\/]+)/)
    const slugFromPath = pathMatch ? pathMatch[1] : null
    const hash = router.asPath.includes('#') ? router.asPath.split('#')[1] : null
    
    if (!slugFromPath) {
      return
    }
    
    // Find the new chapter info
    const newChapter = chapters.find(ch => ch.slug === slugFromPath)
    if (!newChapter) {
      return
    }
    
    // Only clear data if chapter actually changed
    if (slugFromPath !== currentSlug) {
      setLoading(true)
      setVerses([])
      setAllTranslations({})
      setCurrentSlug(slugFromPath)
      setCurrentChapterNo(newChapter.id || newChapter.chapterNo)
      setCurrentChapterName(newChapter.name)
      setIsInitialLoad(false)
      setNavigationCount(prev => prev + 1)
    } else {
      // Same chapter, just hash change - show brief loading
      setLoading(true)
      setNavigationCount(prev => prev + 1)
      loadingTimeoutRef.current = setTimeout(() => {
        setLoading(false)
        loadingTimeoutRef.current = null
      }, 200)
    }
  }, [router.asPath, chapters]) // Trigger on ANY asPath change

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current)
      }
      if (dataLoadingTimeoutRef.current) {
        clearTimeout(dataLoadingTimeoutRef.current)
      }
      if (initialLoadingTimeoutRef.current) {
        clearTimeout(initialLoadingTimeoutRef.current)
      }
    }
  }, [])

  // Fetch data when chapter changes
  useEffect(() => {
    // Skip initial load - we already have data from getStaticProps
    if (isInitialLoad) {
      setIsInitialLoad(false)
      return
    }

    // Skip if no chapter number
    if (!currentChapterNo) return

    const fetchChapterData = async () => {
      // Clear any existing data loading timeout
      if (dataLoadingTimeoutRef.current) {
        clearTimeout(dataLoadingTimeoutRef.current)
        dataLoadingTimeoutRef.current = null
      }

      setLoading(true)

      try {
        // Fetch ONLY the translation data (verses contain both Arabic and translation)
        const chapterDetails = await getChapterDetails(currentChapterNo, translationCode)
        
        if (chapterDetails && chapterDetails.verses) {
          setVerses(chapterDetails.verses)

          // Update allTranslations - no need to fetch additional translations
          // Just update the current translation
          const newAllTranslations = {
            [translationCode]: chapterDetails.verses,
          }

          setAllTranslations(newAllTranslations)
          
          // Small delay to ensure DOM is ready before removing loading
          dataLoadingTimeoutRef.current = setTimeout(() => {
            setLoading(false)
            dataLoadingTimeoutRef.current = null
          }, 100)
        } else {
          setLoading(false)
        }
      } catch (error) {
        setLoading(false)
      }
    }

    fetchChapterData()
  }, [currentChapterNo, currentSlug]) // Re-fetch when chapter changes

  // Handle initial data from getStaticProps
  useEffect(() => {
    if (initialVerses && initialVerses.length > 0 && loading) {
      setVerses(initialVerses)
      setAllTranslations(initialAllTranslations || {})
      initialLoadingTimeoutRef.current = setTimeout(() => {
        setLoading(false)
        initialLoadingTimeoutRef.current = null
      }, 100)
    }
  }, []) // Run once on mount

  // Check if we should redirect to a translation-specific URL
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!router.isReady) return
    
    try {
      const savedSettings = localStorage.getItem('settings')
      if (savedSettings) {
        const settings = JSON.parse(savedSettings)
        const savedTranslation = settings.translation
        
        // If saved translation is different from first translation AND we're not already on that URL
        if (savedTranslation && !isFirstTranslation(savedTranslation) && savedTranslation !== translationCode) {
          const newUrl = buildChapterUrl(savedTranslation, chapterSlug)
          // Only redirect if we're not already on this URL
          if (router.asPath !== newUrl) {
            router.replace(newUrl)
          }
        }
      }
    } catch (error) {
      console.error('Error checking saved translation:', error)
    }
  }, [chapterSlug, translationCode])

  // Handle router loading state
  if (router.isFallback) {
    return <div>Loading...</div>
  }



  // Listen for translation changes from settings
  useEffect(() => {
    const handleTranslationChange = async (event) => {
      const newTranslation = event.detail.translation
      
      if (newTranslation === translationCode) {
        return // Already showing this translation
      }
      
      setLoading(true)
      setTranslationCode(newTranslation)

      try {
        // Fetch new translation data
        const chapterDetails = await getChapterDetails(chapterNo, newTranslation)
        
        if (chapterDetails && chapterDetails.verses) {
          setVerses(chapterDetails.verses)

          // Get available translations for the new translation's language
          const currentLanguage = Object.keys(translationData).find(lang => 
            translationData[lang].some(t => t.code === newTranslation)
          )
          
          const newAvailableTranslations = currentLanguage 
            ? translationData[currentLanguage] 
            : [{ code: newTranslation, name: newTranslation }]
          
          setAvailableTranslations(newAvailableTranslations)

          // Update allTranslations object
          const newAllTranslations = {
            [newTranslation]: chapterDetails.verses,
          }

          // Fetch additional translations for this language
          const otherTranslations = newAvailableTranslations.filter(t => t.code !== newTranslation)
          
          if (otherTranslations.length > 0) {
            try {
              const otherTranslationData = await Promise.all(
                otherTranslations.slice(0, 2).map(t =>
                  getChapterDetails(chapterNo, t.code).catch(() => null)
                )
              )

              otherTranslations.slice(0, 2).forEach((trans, index) => {
                if (otherTranslationData[index] && otherTranslationData[index].verses) {
                  newAllTranslations[trans.code] = otherTranslationData[index].verses
                }
              })
            } catch (error) {
              console.error('Error loading additional translations:', error)
            }
          }

          setAllTranslations(newAllTranslations)
        }
      } catch (error) {
        console.error('Error fetching new translation:', error)
      } finally {
        setLoading(false)
      }
    }

    window.addEventListener('translationChanged', handleTranslationChange)
    
    return () => {
      window.removeEventListener('translationChanged', handleTranslationChange)
    }
  }, [translationCode, chapterNo])

  // Safeguard: Show error if critical data is missing
  if (!verses || !allTranslations || !chapters) {
    console.error('=== CRITICAL DATA MISSING ===')
    console.error('Verses:', !!verses, verses?.length)
    console.error('AllTranslations:', !!allTranslations, allTranslations ? Object.keys(allTranslations) : 'null')
    console.error('Chapters:', !!chapters, chapters?.length)
    console.error('============================')
    
    return (
      <Layout>
        <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#fff', minHeight: '100vh' }}>
          <h2 style={{ color: 'red' }}>Error: Critical data missing</h2>
          <p>Some required data is not available:</p>
          <pre style={{ textAlign: 'left', backgroundColor: '#f5f5f5', padding: '1rem' }}>
{`Verses: ${!!verses} (${verses?.length || 0} items)
All Translations: ${!!allTranslations} (keys: ${allTranslations ? Object.keys(allTranslations).join(', ') : 'none'})
Chapters: ${!!chapters} (${chapters?.length || 0} items)
Translation Code: ${translationCode}
Chapter No: ${chapterNo}`}
          </pre>
          <button onClick={() => window.location.reload()} style={{ padding: '10px 20px', fontSize: '16px' }}>
            Reload Page
          </button>
        </div>
      </Layout>
    )
  }

  console.log('=== RENDERING CHAPTER CONTENT ===')

  return (
    <>
      <Meta
        title={`${t("Chapter")} ${currentChapterName} | ${config?.metaTitle}`}
        description={`Chapter ${currentChapterName}. ${config?.metaDescription}`}
        url={`${server}/chapters/${currentSlug}`}
        image={`${server}/img/logo/${config?.localizationCode}/s_logo.png`}
        type="website"
      />
      <ChapterContent
        key={`${currentSlug}-${router.asPath}`}
        contentType={mode}
        contentTitle={contentTitle}
        chapterNo={currentChapterNo}
        chapterName={currentChapterName}
        chapterSlug={currentSlug}
        chapterMp3Url={chapterMp3Url}
        verses={verses}
        allTranslations={allTranslations}
        chapters={chapters}
        loading={loading}
        currentTranslation={translationCode}
        availableTranslations={availableTranslations}
      />
    </>
  )
}

Chapter.getLayout = function getLayout(page) {
  return <Layout>{page}</Layout>
}

export async function getStaticProps(context) {
  const slug = context.params.slug
  
  // Use the first available translation for base route
  const translationCode = getFirstAvailableTranslation()
  const availableTranslations = getAvailableTranslations()

  try {
    const decodedSlug = decodeURIComponent(slug)
    const chaptersInfo = await getChaptersInfo()
    const chapter = chaptersInfo.find((ch) => ch.slug === decodedSlug)
    
    if (!chapter) {
      return { notFound: true }
    }

    const chapterNo = chapter.id || chapter.chapterNo
    
    console.log(`Base route: Fetching chapter ${chapterNo} (${chapter.slug}) with first translation: ${translationCode}`)

    // Fetch the primary (first) translation
    const chapterDetails = await getChapterDetails(chapterNo, translationCode)
    
    if (!chapterDetails || !chapterDetails.verses) {
      console.error(`Failed to load first translation ${translationCode} for chapter ${chapterNo}`)
      return { notFound: true }
    }

    // Prepare allTranslations object
    const allTranslationsObj = {
      [translationCode]: chapterDetails.verses,
    }

    // Fetch other available translations for this language (up to 2 more)
    const otherTranslations = availableTranslations.filter(t => t.code !== translationCode)
    
    if (otherTranslations.length > 0) {
      try {
        const otherTranslationData = await Promise.all(
          otherTranslations.slice(0, 2).map(t =>
            getChapterDetails(chapterNo, t.code).catch(() => null)
          )
        )

        otherTranslations.slice(0, 2).forEach((trans, index) => {
          if (otherTranslationData[index] && otherTranslationData[index].verses) {
            allTranslationsObj[trans.code] = otherTranslationData[index].verses
          }
        })
      } catch (error) {
        console.error('Error loading additional translations:', error)
      }
    }

    console.log(`Base route loaded translations:`, Object.keys(allTranslationsObj))

    return {
      props: {
        chapterNo,
        chapterName: chapter.name,
        chapterSlug: chapter.slug,
        chapterMp3Url: chapterDetails.mp3Url,
        verses: chapterDetails.verses,
        allTranslations: allTranslationsObj,
        chapters: chaptersInfo,
        contentTitle: chapter.name,
        mode: "chapter",
        loading: false,
        translationCode,
        availableTranslations,
      },
      revalidate: 3600,
    }
  } catch (error) {
    console.error("Error in getStaticProps:", error)
    return {
      notFound: true,
    }
  }
}

export async function getStaticPaths() {
  try {
    const chapters = await getChaptersInfo()
    
    if (!chapters || !Array.isArray(chapters)) {
      console.error('Failed to load chapters info for static paths')
      return {
        paths: [],
        fallback: 'blocking',
      }
    }

    const paths = chapters.map((chapter) => ({
      params: {
        slug: chapter.slug,
      },
    }))

    return {
      paths,
      fallback: 'blocking',
    }
  } catch (error) {
    console.error('Error in getStaticPaths:', error)
    return {
      paths: [],
      fallback: 'blocking',
    }
  }
}
