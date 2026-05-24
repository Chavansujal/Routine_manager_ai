import { motion } from "framer-motion";

export default function LoadingScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
      <motion.div
        className="h-20 w-20 rounded-full border border-cyan-300/30 border-t-cyan-300"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      />
    </div>
  );
}
