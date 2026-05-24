/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      boxShadow: {
        premium: "0 24px 80px rgba(15, 23, 42, 0.24)",
        glow: "0 0 32px rgba(56, 189, 248, 0.24)"
      }
    }
  },
  plugins: []
};
