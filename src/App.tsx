import React, { useState, useMemo, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { auth } from './firebase'; // ודא שהנתיב תואם למיקום קובץ ה-firebase.ts שלך
import Homepage from './pages/Homepage';
import Header from './menu/Header';
import Footer from './menu/Footer';
import MovieChatBot from './components/MovieChatBot';
import { AgeVerificationModal, AgeGroup } from './components/AgeVerificationModal';
import ApiData from './ApiData';
import { onAuthStateChanged, User } from 'firebase/auth';
import LiveChatWidget from './components/LiveChatWidget';



function App() {
  const [user, setUser] = useState<User | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('mypro_dark_mode') === 'true';
  });

  // ניהול מצב הגיל של המשתמש (ברירת מחדל מחמירה 'all' עד שיבחר)
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(() => {
    return (localStorage.getItem('mypro_age_group') as AgeGroup) || 'all';
  });

  // שליטה בפתיחה ידנית של חלונית הגיל
  const [openAgeModal, setOpenAgeModal] = useState<boolean>(false);

  // האזנה להתחברות / התנתקות של המשתמש ב-Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('mypro_dark_mode', String(next));
      return next;
    });
  };

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: darkMode ? 'dark' : 'light',
        },
      }),
    [darkMode]
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {/* חלונית אימות הגיל */}
      <AgeVerificationModal
        openForce={openAgeModal}
        onCloseForce={() => setOpenAgeModal(false)}
        onSelectAge={(selected) => setAgeGroup(selected)}
      />

      {/* העברת המשתמש המחובר ל-Header כדי להציג שם כפתור התחברות/התנתקות */}
      <Header darkMode={darkMode} onToggleDarkMode={toggleDarkMode} user={user} />

      <Routes>
        <Route
          path="/"
          element={
            <Homepage
              ageGroup={ageGroup}
              onOpenAgeModal={() => setOpenAgeModal(true)}
            />
          }
        />
        {/* העברת המשתמש גם לעמוד ה-Swipe כדי לזהות מי מחליק על סרטים */}
        <Route path="/swipe" element={<ApiData user={user} />} />
      </Routes>

      <MovieChatBot />
      <LiveChatWidget user={user} />

      <Footer />
    </ThemeProvider>
  );
}

export default App;
