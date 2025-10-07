import { useState } from 'react';
import Calculator from './components/Calculator';
import './index.css';

function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  return (
    <div className="min-h-screen bg-base-200 flex flex-col items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <button
          onClick={toggleTheme}
          className="btn btn-circle btn-ghost"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>

      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-primary mb-2">Calculator</h1>
        <p className="text-base-content/70">A modern, production-ready calculator app</p>
      </div>

      <Calculator />

      <footer className="mt-8 text-center text-base-content/60 text-sm">
        <p>Built with React, TypeScript, and Tailwind CSS</p>
      </footer>
    </div>
  );
}

export default App;
