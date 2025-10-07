# Calculator App

A modern, production-ready calculator application built with React, TypeScript, and Tailwind CSS.

## Features

- ✨ Clean, modern UI with DaisyUI components
- 🌓 Light/Dark theme toggle
- 🔢 Full arithmetic operations (+, -, ×, ÷)
- 📱 Fully responsive design
- ⌨️ Keyboard support
- 🎯 Production-ready with strict TypeScript
- 🚀 Fast development with Vite
- ♿ Accessible WCAG compliant design

## Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety with strict mode
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **DaisyUI** - Component library for Tailwind
- **ESLint** - Code linting

## Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0

## Installation

1. Clone the repository or navigate to the project directory:

```bash
cd build-a-calculator
```

2. Install dependencies:

```bash
pnpm install
```

## Development

Start the development server:

```bash
pnpm dev
```

The app will be available at `http://localhost:3000`

## Build

Create a production build:

```bash
pnpm build
```

The optimized files will be in the `dist/` directory.

## Preview Production Build

Preview the production build locally:

```bash
pnpm preview
```

## Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm preview` - Preview production build
- `pnpm lint` - Run ESLint
- `pnpm type-check` - Run TypeScript type checking

## Project Structure

```
build-a-calculator/
├── public/              # Static assets
│   └── calculator-icon.svg
├── src/
│   ├── components/      # React components
│   │   ├── Button.tsx
│   │   ├── Calculator.tsx
│   │   └── Display.tsx
│   ├── utils/          # Utility functions
│   │   └── calculator.ts
│   ├── App.tsx         # Main app component
│   ├── main.tsx        # Entry point
│   └── index.css       # Global styles
├── index.html          # HTML template
├── package.json        # Dependencies and scripts
├── tsconfig.json       # TypeScript config
├── vite.config.ts      # Vite config
├── tailwind.config.js  # Tailwind config
└── README.md           # This file
```

## Usage

### Basic Operations

- Click number buttons to input numbers
- Click operation buttons (+, -, ×, ÷) to perform calculations
- Click "=" to get the result
- Click "AC" to clear all
- Click "⌫" to delete last digit

### Special Functions

- **± button** - Toggle positive/negative
- **% button** - Convert to percentage
- **. button** - Add decimal point
- **Theme toggle** - Switch between light and dark mode

### Keyboard Support

The calculator automatically handles:
- Decimal point precision
- Division by zero errors
- Floating point arithmetic issues

## Code Quality

- Strict TypeScript with no `any` types
- ESLint with React and TypeScript rules
- Clean component architecture
- Proper error handling
- Accessible UI components

## License

MIT

## Author

Built with ❤️ using Genesis AI Software Architect
