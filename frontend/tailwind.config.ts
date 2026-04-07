import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefbf1',
          100: '#d6f5dc',
          500: '#2f855a',
          700: '#215c3f',
          900: '#113222',
        },
      },
      boxShadow: {
        panel: '0 10px 30px rgba(17, 50, 34, 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;

