/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        mat: "#0f172a",
        redCorner: "#b91c1c",
        blueCorner: "#1d4ed8",
      },
    },
  },
  plugins: [],
};

export default config;

