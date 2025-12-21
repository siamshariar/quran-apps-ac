"use client"
import { useState, useContext, useEffect } from "react"
import { SettingsContext } from "../../contexts/SettingsContext"
import { Checkbox } from "@mui/material"
import FormControlLabel from "@mui/material/FormControlLabel"
import IconButton from "@mui/material/IconButton"
import SearchIcon from "../icons/Search"
import ChevronLeftIcon from "../icons/ChevronLeft"
import styles from "./translation-modal.module.scss"
import { t, getAvailableTranslations, config, showMultiTranslation, translationData } from "../../lib/config"

const STORAGE_KEY = 'selectedTranslation'

export default function TranslationModalContent({ onBack, isOpen = true }) {
  const { translation, changeTranslation } = useContext(SettingsContext)
  const [searchQuery, setSearchQuery] = useState("")
  const [isClosing, setIsClosing] = useState(false)

  // Helper function to extract country name without emoji
  const extractCountryName = (text) => {
    // Remove emoji flags using regex (flags are in range U+1F1E6 to U+1F1FF)
    return text.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '').trim()
  }

  // Group translations by country/language
  const groupTranslationsByCountry = () => {
    const grouped = {}
    
    if (showMultiTranslation) {
      // Multi-translation mode: Show all translations from translationData
      // Group by country/language name (clean, without emojis)
      Object.entries(translationData).forEach(([language, translations]) => {
        const cleanLanguageName = extractCountryName(language)
        grouped[cleanLanguageName] = translations.map(trans => ({
          code: trans.code,
          name: trans.name,
          displayName: trans.name
        }))
      })
    } else {
      // Single translation mode: Show only localization-specific translations
      const availableTranslations = getAvailableTranslations()
      const languageName = config.language || "Translations"
      
      grouped[languageName] = availableTranslations.map(trans => ({
        code: trans.code,
        name: trans.name,
        displayName: trans.name
      }))
    }
    
    return grouped
  }

  const groupedTranslations = groupTranslationsByCountry()

  // Load saved translation from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTranslation = localStorage.getItem(STORAGE_KEY)
      if (savedTranslation && !translation) {
        changeTranslation(savedTranslation)
      }
    }
  }, [])

  // Auto-select first translation if none is selected and no saved translation
  useEffect(() => {
    if (!translation && isOpen) {
      if (typeof window !== 'undefined') {
        const savedTranslation = localStorage.getItem(STORAGE_KEY)
        if (savedTranslation) {
          changeTranslation(savedTranslation)
          return
        }
      }
      
      const firstGroup = Object.values(groupedTranslations)[0]
      if (firstGroup && firstGroup.length > 0) {
        changeTranslation(firstGroup[0].code)
      }
    }
  }, [translation, isOpen, groupedTranslations, changeTranslation])

  // Filter translations based on search query
  const filteredTranslations = Object.entries(groupedTranslations).reduce((acc, [country, translations]) => {
    const filtered = translations.filter(
      (t) =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        country.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    if (filtered.length > 0) {
      acc[country] = filtered
    }
    return acc
  }, {})

  const handleTranslationToggle = (translationCode) => {
    // Update the primary translation
    changeTranslation(translationCode)
    
    // Save to localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, translationCode)
    }
    
    // Dispatch event to notify translation change
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('translationChanged', {
        detail: { translation: translationCode }
      }))
    }
  }

  const handleBack = (event) => {
    // Prevent event propagation to avoid double triggers
    if (event) {
      event.preventDefault()
      event.stopPropagation()
    }

    if (isClosing) return // Prevent multiple calls

    setIsClosing(true)
    setTimeout(() => {
      setIsClosing(false)
      if (onBack) {
        onBack()
      }
    }, 300)
  }

  return (
    <div className={`${styles.translationModal} ${isClosing ? styles.closing : ""}`}>
      <div className={styles.header}>
        <IconButton onClick={handleBack} className={styles.btn} disabled={isClosing}>
          <ChevronLeftIcon />
        </IconButton>
        <h2 className={styles.title}>{t("Select Translation")}</h2>
      </div>
      <div className={styles.searchContainer}>
        <div className={styles.searchWrapper}>
          <SearchIcon className={styles.searchIcon} />
          <input
            type="text"
            placeholder={t("Search by country or translator...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </div>
      <div className={styles.content}>
        <div className={styles.languageList}>
          {Object.entries(filteredTranslations).map(([country, translations]) => (
            <div key={country} className={styles.languageSection}>
              <div className={styles.languageHeader}>
                <span className={styles.languageName}>{country}</span>
                <span className={styles.translationCount}>({translations.length})</span>
              </div>
              <div className={styles.translationList}>
                {translations.map((trans) => (
                  <div key={trans.code} className={styles.translationItem}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={translation === trans.code}
                          onChange={() => handleTranslationToggle(trans.code)}
                          className={styles.checkbox}
                          name="translation-selection"
                        />
                      }
                      label={
                        <div className={styles.translationInfo}>
                          <span className={styles.translationName}>{trans.displayName}</span>
                        </div>
                      }
                      className={styles.formControlLabel}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
