/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  safelist: ["md:col-span-1", "md:col-span-2", "md:col-span-3", "md:col-span-4"],
  theme: {
    extend: {
      // One typeface for the whole project.
      fontFamily: {
        sans: ['"Hind Siliguri"', "system-ui", "sans-serif"],
        mono: ['"Hind Siliguri"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
