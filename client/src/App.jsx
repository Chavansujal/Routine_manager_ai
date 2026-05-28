import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { DataProvider } from "./state/DataContext";
import { useAuth } from "./state/AuthContext";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import LoadingScreen from "./components/LoadingScreen";



export default function App() {
  const { user, booting } = useAuth();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", user?.preferences?.theme !== "light");
  }, [user]);

  if (booting) return <LoadingScreen />;

  return (
    <AnimatePresence mode="wait">
      {user ? (
        <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <DataProvider>
            <Dashboard />
          </DataProvider>
        </motion.div>
      ) : (
        <motion.div key="auth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <AuthPage />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
