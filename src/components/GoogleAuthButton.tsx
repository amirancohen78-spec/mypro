import { Button } from '@mui/material';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase'; // ודא שהנתיב תואם למיקום של firebase.ts

export const GoogleAuthButton = ({ user }: { user: User | null }) => {
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("שגיאה בהתחברות:", error);
    }
  };

  if (user) {
    return (
      <Button variant="outlined" color="inherit" onClick={() => signOut(auth)}>
        התנתק ({user.displayName})
      </Button>
    );
  }

  return (
    <Button variant="contained" color="primary" onClick={handleLogin}>
      התחבר עם Google
    </Button>
  );
};
