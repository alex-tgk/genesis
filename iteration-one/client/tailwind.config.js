/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      borderRadius: {
        DEFAULT: '2px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: '#6366F1',
        secondary: '#8B5CF6',
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
      },
    },
  },
  plugins: [require('daisyui')],
  daisyui: {
    themes: [
      {
        genesis: {
          'primary': '#6366F1',
          'secondary': '#8B5CF6',
          'accent': '#06B6D4',
          'neutral': '#1F2937',
          'base-100': '#F9FAFB',
          'base-200': '#FFFFFF',
          'base-300': '#E5E7EB',
          'info': '#3B82F6',
          'success': '#10B981',
          'warning': '#F59E0B',
          'error': '#EF4444',
          '--rounded-box': '2px',
          '--rounded-btn': '2px',
          '--rounded-badge': '2px',
          '--animation-btn': '0.15s',
          '--animation-input': '0.15s',
          '--btn-focus-scale': '0.98',
        },
      },
    ],
  },
};
