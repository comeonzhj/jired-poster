/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: '#1E1E1E',
        light: '#FFFFFF',
        gray: '#EFEFEF',
        accent: '#FFE012',
        xhs: '#FF213A', // 小红书主题色
      },
    },
  },
  plugins: [],
}

