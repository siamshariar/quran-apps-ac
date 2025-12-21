/**
 * Dynamic Translation Route - Universal Chapter Page
 * 
 * This page dynamically handles ANY translation code in the URL
 * Example URLs:
 * - /korean_rwwad/chapters/11-hud
 * - /korean_hamid/chapters/11-hud
 * - /vietnamese_rwwad/chapters/11-hud
 * - /chinese_makin/chapters/11-hud
 * - etc.
 */

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/router";
import { server, config, t, translationData, getAvailableTranslations } from "../../../lib/config";
import { getChaptersInfo, getChapterDetails } from "../../../lib/fetch";
import Layout from "../../../components/layouts/layout-chapter";
import Meta from "../../../components/core/meta";
import ChapterContent from "../../../components/layout2/surah/content";

export default function DynamicTranslationChapter({
  chapters,
  chapterNo,
  chapterName,
  chapterSlug,
  chapterMp3Url,
  verses: initialVerses,
  allTranslations: initialAllTranslations,
  contentTitle,
  mode,
  loading: initialLoading,
  translationCode: initialTranslationCode,
  availableTranslations: initialAvailableTranslations,
}) {
  const router = useRouter();
  const [verses, setVerses] = useState(initialVerses);
  const [allTranslations, setAllTranslations] = useState(initialAllTranslations);
  const [translationCode, setTranslationCode] = useState(initialTranslationCode);
  const [availableTranslations, setAvailableTranslations] = useState(initialAvailableTranslations);
  const [loading, setLoading] = useState(initialLoading);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isFetching, setIsFetching] = useState(false); // Prevent duplicate fetches
  const [currentChapterSlug, setCurrentChapterSlug] = useState(chapterSlug); // Track current chapter
  const lastFetchKey = useRef(`${initialTranslationCode}-${chapterNo}`); // Track last fetch to prevent duplicates

  // Detect when slug changes (navigating to different chapter)
  useEffect(() => {
    if (router.query.slug && router.query.slug !== currentChapterSlug) {
      console.log(`Chapter changed from ${currentChapterSlug} to ${router.query.slug}`);
      setCurrentChapterSlug(router.query.slug);
      setIsInitialLoad(false);
      // This will be handled by full page navigation, not shallow routing
      // So this effect is just for logging
    }
  }, [router.query.slug, currentChapterSlug]);

  // Sync translationCode with URL when route changes (shallow routing)
  useEffect(() => {
    if (router.query.translationCode && router.query.translationCode !== translationCode) {
      console.log(`🔄 URL changed: updating translationCode from ${translationCode} to ${router.query.translationCode}`);
      console.log(`📊 Stack trace:`, new Error().stack);
      setTranslationCode(router.query.translationCode);
      setIsInitialLoad(false);
    }
  }, [router.query.translationCode, translationCode]);

  // Update context translation when URL changes
  useEffect(() => {
    if (translationCode && typeof window !== 'undefined') {
      // Dispatch event to update settings context
      window.dispatchEvent(new CustomEvent('urlTranslationChange', {
        detail: { translation: translationCode }
      }));
    }
  }, [translationCode]);

  // Fetch new data when translationCode OR chapterNo changes
  useEffect(() => {
    const fetchKey = `${translationCode}-${chapterNo}`;
    console.log(`📡 Fetch Effect Triggered - fetchKey: ${fetchKey}, lastFetchKey: ${lastFetchKey.current}`);
    console.log(`   isInitialLoad: ${isInitialLoad}, isFetching: ${isFetching}`);
    
    // Always skip on initial mount - we already have data from getStaticProps
    if (isInitialLoad) {
      console.log('⏭️ Skipping fetch - initial load');
      setIsInitialLoad(false);
      lastFetchKey.current = fetchKey; // Mark this as already fetched
      setLoading(false); // Ensure loading is false for initial data
      return;
    }

    // Skip if we already fetched this exact combination
    if (lastFetchKey.current === fetchKey) {
      console.log('⏭️ Skipping fetch - already have this data');
      return;
    }

    // Prevent duplicate fetches
    if (isFetching) {
      console.log('⏸️ Already fetching, skipping duplicate request');
      return;
    }

    const fetchTranslationData = async () => {
      console.log(`🔄 Fetching ONLY translation data: ${translationCode}, chapter: ${chapterNo}`);
      lastFetchKey.current = fetchKey; // Mark as fetching this combination
      setIsFetching(true);
      setLoading(true);

      try {
        // Get available translations for this translation's language
        const currentLanguage = Object.keys(translationData).find(lang => 
          translationData[lang].some(t => t.code === translationCode)
        );
        
        const newAvailableTranslations = currentLanguage 
          ? translationData[currentLanguage] 
          : [{ code: translationCode, name: translationCode }];
        
        setAvailableTranslations(newAvailableTranslations);

        // Fetch the translation data
        const chapterDetails = await getChapterDetails(chapterNo, translationCode);
        
        if (chapterDetails && chapterDetails.verses) {
          // Update verses with new translation data
          setVerses(chapterDetails.verses);

          // Update allTranslations with new translation
          const newAllTranslations = {
            [translationCode]: chapterDetails.verses,
          };

          setAllTranslations(newAllTranslations);
          
          console.log(`✅ Updated translation: ${translationCode}`);
        } else {
          console.error(`No data returned for translation ${translationCode}`);
        }
      } catch (error) {
        console.error('Error fetching translation data:', error);
      } finally {
        setLoading(false);
        setIsFetching(false);
      }
    };

    fetchTranslationData();
  }, [translationCode, chapterNo]); // Re-fetch whenever translation or chapter changes

  // Get localization code for current translation
  const getLocalizationForTranslation = (transCode) => {
    // Map translation codes to localization codes
    const translationToLocale = {
      // German
      german_bubenheim: 'de',
      german_aburida: 'de',
      german_rwwad: 'de',
      // Portuguese
      portuguese_nasr: 'pt',
      por_samirelhayek: 'pt',
      // Add other mappings as needed
      // Vietnamese
      vietnamese_hassan: 'vn',
      vietnamese_rwwad: 'vn',
      vietnamese_mokhtasar: 'vn',
      // Korean
      korean_hamid: 'kr',
      korean_rwwad: 'kr',
      // Chinese
      chinese_makin: 'cn',
      chinese_suliman: 'cn',
      chinese_mayolong: 'cn',
      chinese_mokhtasar: 'cn',
      // Japanese
      japanese_saeedsato: 'jp',
      japanese_mokhtasar: 'jp',
      // Danish
      'dan-hadiabdollahian': 'dk',
      'dan-vandetaal': 'dk',
      // Khmer
      khmer_cambodia: 'kh',
      khmer_rwwad: 'kh',
      khmer_mokhtasar: 'kh',
      // Filipino
      tagalog_rwwad: 'ph',
      bisayan_rwwad: 'ph',
      iranun_sarro: 'ph',
      maguindanao_rwwad: 'ph',
      tagalog_mokhtasar: 'ph',
      // French
      french_rashid: 'fr',
      french_montada: 'fr',
      french_hameedullah: 'fr',
      french_mokhtasar: 'fr',
      // Turkish
      turkish_rwwad: 'tr',
      turkish_shaban: 'tr',
      turkish_shahin: 'tr',

    };
    return translationToLocale[transCode] || config?.localizationCode;
  };

  const currentLocalization = getLocalizationForTranslation(translationCode);

  return (
    <>
      <Meta
        title={`${t('Chapter')} ${chapterName} | ${config?.metaTitle}`}
        description={`Chapter ${chapterName}. ${config?.metaDescription}`}
        url={`${server}/${translationCode}/chapters/${chapterSlug}`}
        image={`${server}/img/logo/${currentLocalization}/logo.png`}
        type="website"
      />

      <ChapterContent
        contentType={mode}
        contentTitle={contentTitle}
        chapterNo={chapterNo}
        chapterName={chapterName}
        chapterSlug={chapterSlug}
        chapterMp3Url={chapterMp3Url}
        verses={verses}
        allTranslations={allTranslations}
        chapters={chapters}
        loading={loading}
        currentTranslation={translationCode}
        availableTranslations={availableTranslations}
      />
    </>
  );
}

DynamicTranslationChapter.getLayout = function getLayout(page) {
  return <Layout>{page}</Layout>;
};

export async function getStaticProps(context) {
  const { translationCode, slug } = context.params;
  
  try {
    // Validate translation code
    const allTranslationCodes = Object.values(translationData)
      .flat()
      .map(t => t.code);
    
    if (!allTranslationCodes.includes(translationCode)) {
      return { notFound: true };
    }

    const decodedSlug = decodeURIComponent(slug);
    const chaptersInfo = await getChaptersInfo();
    const chapter = chaptersInfo.find((ch) => ch.slug === decodedSlug);
    
    if (!chapter) {
      return { notFound: true };
    }

    const chapterNo = chapter.id || chapter.chapterNo;

    // Get available translations for this language
    const currentLanguage = Object.keys(translationData).find(lang => 
      translationData[lang].some(t => t.code === translationCode)
    );
    
    const availableTranslations = currentLanguage 
      ? translationData[currentLanguage] 
      : [{ code: translationCode, name: translationCode }];

    // Try to fetch the primary translation with timeout and error handling
    let chapterDetails = null;
    try {
      chapterDetails = await getChapterDetails(chapterNo, translationCode);
    } catch (error) {
      console.error(`Failed to load translation ${translationCode} for chapter ${chapterNo}:`, error.message);
      // Continue with fallback - don't fail the build
    }
    
    // If primary translation failed, try to get basic chapter info without translation
    if (!chapterDetails || !chapterDetails.verses) {
      console.warn(`Using fallback for ${translationCode}/chapters/${chapter.slug} - translation API failed`);
      
      // Create minimal chapter data structure
      chapterDetails = {
        chapterNo,
        verses: [], // Empty verses - will be loaded client-side
        mp3Url: chapter.mp3Url || '',
      };
    }
    
    // Prepare allTranslations object - only include what we successfully loaded
    const allTranslationsObj = {};
    if (chapterDetails.verses && chapterDetails.verses.length > 0) {
      allTranslationsObj[translationCode] = chapterDetails.verses;
    }

    console.log(`✅ Built static page for ${translationCode}/chapters/${chapter.slug}`);

    return {
      props: {
        chapterNo: chapterDetails.chapterNo || chapterNo,
        chapterName: chapter.name,
        chapterSlug: chapter.slug,
        chapterMp3Url: chapterDetails.mp3Url || chapter.mp3Url || '',
        verses: chapterDetails.verses || [],
        allTranslations: allTranslationsObj,
        chapters: chaptersInfo,
        contentTitle: chapter.name,
        mode: "chapter",
        loading: false,
        translationCode,
        availableTranslations,
      },
      revalidate: 3600, // Revalidate every hour (ISR)
    };
  } catch (error) {
    console.error(`Error loading chapter:`, error);
    return { notFound: true };
  }
}

export async function getStaticPaths() {
  try {
    // For build performance, only generate paths for a few key translations
    // Additional translations will be generated on-demand via fallback: 'blocking'
    const keyTranslations = ['vietnamese_hassan', 'vietnamese_rwwad', 'english_saheeh'];
    
    console.log(`📦 Building static paths for key translations only`);
    console.log(`📝 Key translation codes: ${keyTranslations.join(', ')}`);
    
    const chaptersInfo = await getChaptersInfo();
    
    if (!chaptersInfo || !Array.isArray(chaptersInfo)) {
      console.error('Failed to load chapters info for static paths')
      return {
        paths: [],
        fallback: 'blocking',
      }
    }
    
    // Generate paths ONLY for key translations to speed up build
    const paths = [];
    
    keyTranslations.forEach(translationCode => {
      // Use all chapters for complete coverage
      chaptersInfo.forEach(chapter => {
        paths.push({
          params: {
            translationCode,
            slug: chapter.slug,
          },
        });
      });
    });

    console.log(`✅ Generated ${paths.length} static paths for faster builds`);

    return {
      paths,
      fallback: 'blocking', // Generate other pages on-demand
    };
  } catch (error) {
    console.error("Error in getStaticPaths:", error);
    return {
      paths: [],
      fallback: 'blocking',
    };
  }
}
