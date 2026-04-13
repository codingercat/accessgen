/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: { sans:["'DM Sans'","system-ui","sans-serif"], mono:["'JetBrains Mono'","monospace"] },
      colors: {
        bg: { DEFAULT:"#0b0d14", surface:"#13161f", elevated:"#1a1e2e", border:"#252a3d" },
        accent: { DEFAULT:"#6366f1", hover:"#818cf8", muted:"rgba(99,102,241,0.12)" },
      },
    },
  },
  plugins: [],
};
