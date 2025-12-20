import { useState, useEffect, createContext } from "react";
var defaultPin = [];
var defaultLastRead = [];

export const PinContext = createContext();

const PinContextProvider = ({ children }) => {
  // state declare
  const [pin, setPin] = useState(defaultPin);
  const [lastRead, setLastRead] = useState(defaultLastRead);

  // first render
  useEffect(() => {
    const savedPin = localStorage.getItem("pin");
    const newPin = savedPin === null ? defaultPin : JSON.parse(savedPin);
    console.log(`📦 Loading pins from localStorage:`, newPin);
    setPin(newPin);
    saveToLocalStorage(newPin);

    // last read
    const savedLastRead = localStorage.getItem("lastRead");
    const newLastRead = savedLastRead === null ? defaultLastRead : JSON.parse(savedLastRead);
    setLastRead(newLastRead);
    saveLastReadToLocalStorage(newLastRead);
  }, []);

  // helper functions
  const saveToLocalStorage = (pin) => {
    localStorage.setItem("pin", JSON.stringify(pin));
  };

  const saveLastReadToLocalStorage = (lastRead) => {
    localStorage.setItem("lastRead", JSON.stringify(lastRead));
  };

  const checkPinnedAnyVerseOfThisChapter = (arr, chapter) => {
    return arr.some((el) => el.chapter == chapter);
  };

  // Check if exact verse is already pinned (chapter + verse + translationCode)
  const checkExactPinExists = (arr, chapter, verse, translationCode) => {
    const exists = arr.some((el) => {
      const match = el.chapter == chapter && 
        el.verse == verse && 
        el.translationCode === translationCode;
      return match;
    });
    console.log(`🔍 checkExactPinExists: chapter=${chapter}, verse=${verse}, translationCode=${translationCode}, exists=${exists}`);
    if (arr.length > 0) {
      console.log('Current pins:', arr.map(p => `ch${p.chapter}:v${p.verse}:${p.translationCode || 'none'}`).join(', '));
    }
    return exists;
  };

  // change pin functions
  const addPin = (chapter, name, slug, verse, translationCode = null) => {
    console.log(`📌 addPin called: chapter=${chapter}, verse=${verse}, translationCode=${translationCode}`);
    
    // Check if this exact pin already exists
    if (checkExactPinExists(pin, chapter, verse, translationCode)) {
      console.log('⚠️ Pin already exists for this verse');
      return; // Don't add duplicate
    }

    // Remove any existing pin with same chapter+verse+translation, then add new one
    let newPin = pin.filter((el) => 
      !(el.chapter == chapter && el.verse == verse && el.translationCode === translationCode)
    );
    
    // Add the new pin at the beginning
    newPin.unshift({
      chapter: chapter,
      name: name,
      slug: slug,
      verse: verse,
      translationCode: translationCode
    });
    
    console.log(`✅ Pin added successfully. Total pins: ${newPin.length}`);
    saveToLocalStorage(newPin);
    setPin(newPin);
  };

  const removePin = (chapter, verse, translationCode = null) => {
    console.log(`🗑️ removePin called: chapter=${chapter}, verse=${verse}, translationCode=${translationCode}`);
    console.log('Current pins before removal:', pin.map(p => `ch${p.chapter}:v${p.verse}:${p.translationCode || 'none'}`).join(', '));
    
    let newPin = pin.filter((el) => {
      // Remove pin that matches chapter, verse, and translationCode
      if (el.chapter == chapter && el.verse == verse) {
        // If translation codes match (or both are null), remove it
        if (el.translationCode === translationCode) {
          console.log(`  ❌ Removing pin: ch${el.chapter}:v${el.verse}:${el.translationCode}`);
          return false;
        }
      }
      return true;
    });
    
    console.log(`✅ Pin removed. Remaining pins: ${newPin.length}`);
    saveToLocalStorage(newPin);
    setPin(newPin);
  };

  // last read functions
  const checkIfLastReadAnyVerseOfThisChapter = (arr, chapter) => {
    return arr.some((el) => el.chapter == chapter);
  };

  const addLastRead = (chapter, name, slug, verse) => {
    if (checkIfLastReadAnyVerseOfThisChapter(lastRead, chapter)) {
      let newLastRead = [{
        chapter: chapter,
        name: name,
        slug: slug,
        verse: verse,
        date: Date.now()
      }];

      lastRead.forEach((el) => {
        if (el.chapter != chapter) newLastRead.push(el)
      });
      saveLastReadToLocalStorage(newLastRead);
      setLastRead(newLastRead);
    } else {
      let newLastRead = lastRead.slice(); // assign lastRead to newLastRead
      newLastRead.unshift({
        chapter: chapter,
        name: name,
        slug: slug,
        verse: verse,
        date: Date.now()
      });
      saveLastReadToLocalStorage(newLastRead);
      setLastRead(newLastRead);
    }
  };

  return (
    <PinContext.Provider
      value={{
        pin,
        addPin,
        removePin,
        lastRead,
        addLastRead
      }}
    >
      {children}
    </PinContext.Provider>
  );
};

export default PinContextProvider;
