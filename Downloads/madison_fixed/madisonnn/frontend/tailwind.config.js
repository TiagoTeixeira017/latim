/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  important: true,
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2E6DA4',
          light:   '#EBF3FB',
        },
        surface:      '#FFFFFF',
        border:       '#D0DFF0',
        'text-main':  '#1A2B3C',
        'text-muted': '#6B7C93',
        danger:       '#C0392B',
        success:      '#1E7E4A',
        warning:      '#B7770D',
        background:   '#F4F8FC',
      },
      fontFamily: {
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
