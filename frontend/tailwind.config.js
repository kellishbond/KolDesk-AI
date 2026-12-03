
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#E8F3EF",
          100: "#CDE5DA",
          500: "#16A36A",
          600: "#128456",
          700: "#123B32",
        },
        dark: "#172522",
        surface: "#F6F8F7",
      },
    },
  },
  plugins: [],
};
