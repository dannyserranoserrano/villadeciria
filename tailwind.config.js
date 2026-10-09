/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2563eb",
          dark: "#1e40af",
          light: "#3b82f6",
        },
      },
      fontFamily: {
        heading: ["Pacifico", "cursive"],
        body: ["Montserrat", "system-ui", "sans-serif"],
      },
      borderRadius: {
        button: "0.5rem",
      },
    },
  },
  plugins: [],
};
