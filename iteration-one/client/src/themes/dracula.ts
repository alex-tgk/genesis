// Dracula theme for prism-react-renderer
// Based on the official Dracula color palette: https://draculatheme.com/contribute

import type { PrismTheme } from 'prism-react-renderer';

export const draculaTheme: PrismTheme = {
  plain: {
    color: '#f8f8f2',
    backgroundColor: '#282a36',
  },
  styles: [
    {
      types: ['comment', 'prolog', 'doctype', 'cdata'],
      style: {
        color: '#6272a4',
        fontStyle: 'italic' as const,
      },
    },
    {
      types: ['punctuation'],
      style: {
        color: '#f8f8f2',
      },
    },
    {
      types: ['property', 'tag', 'boolean', 'number', 'constant', 'symbol', 'deleted'],
      style: {
        color: '#bd93f9',
      },
    },
    {
      types: ['selector', 'attr-name', 'string', 'char', 'builtin', 'inserted'],
      style: {
        color: '#50fa7b',
      },
    },
    {
      types: ['operator', 'entity', 'url', 'language-css'],
      style: {
        color: '#ffb86c',
      },
    },
    {
      types: ['atrule', 'attr-value', 'keyword'],
      style: {
        color: '#ff79c6',
      },
    },
    {
      types: ['function', 'class-name'],
      style: {
        color: '#8be9fd',
      },
    },
    {
      types: ['regex', 'important', 'variable'],
      style: {
        color: '#ffb86c',
      },
    },
    {
      types: ['important', 'bold'],
      style: {
        fontWeight: 'bold',
      },
    },
    {
      types: ['italic'],
      style: {
        fontStyle: 'italic' as const,
      },
    },
    {
      types: ['entity'],
      style: {
        cursor: 'help',
      },
    },
    {
      types: ['namespace'],
      style: {
        opacity: 0.7,
      },
    },
    // TypeScript/JSX specific
    {
      types: ['parameter'],
      style: {
        color: '#ffb86c',
      },
    },
    {
      types: ['property-access'],
      style: {
        color: '#f8f8f2',
      },
    },
    {
      types: ['maybe-class-name'],
      style: {
        color: '#8be9fd',
      },
    },
    {
      types: ['imports'],
      style: {
        color: '#ff79c6',
      },
    },
  ],
};

// Additional color constants for Dracula theme
export const draculaColors = {
  background: '#282a36',
  currentLine: '#44475a',
  foreground: '#f8f8f2',
  comment: '#6272a4',
  cyan: '#8be9fd',
  green: '#50fa7b',
  orange: '#ffb86c',
  pink: '#ff79c6',
  purple: '#bd93f9',
  red: '#ff5555',
  yellow: '#f1fa8c',
};