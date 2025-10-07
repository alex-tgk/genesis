# Precision Auto Repair - Landing Page

A modern, professional landing page for a car mechanic business built with React, TypeScript, Vite, and Tailwind CSS.

## 🚀 Features

- **Modern Design**: Clean, professional UI with smooth animations and transitions
- **Fully Responsive**: Optimized for mobile, tablet, and desktop devices
- **TypeScript**: Type-safe code with strict TypeScript configuration
- **Tailwind CSS**: Utility-first CSS framework for rapid styling
- **Fast Performance**: Built with Vite for lightning-fast development and builds
- **SEO Optimized**: Meta tags and semantic HTML for better search engine visibility
- **Accessible**: WCAG compliant with proper ARIA labels and semantic markup

## 📋 Sections

- **Hero**: Eye-catching hero section with call-to-action buttons
- **Services**: Comprehensive list of automotive services offered
- **About**: Company history, values, and certifications
- **Testimonials**: Customer reviews and ratings
- **Contact**: Contact form and business information
- **Footer**: Additional links and social media

## 🛠️ Tech Stack

- **React 18**: Modern React with hooks
- **TypeScript**: Type-safe JavaScript
- **Vite**: Next-generation frontend tooling
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Beautiful, consistent icon library
- **ESLint**: Code quality and consistency

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: Version 18.0.0 or higher
- **pnpm**: Version 8.0.0 or higher

To install pnpm if you don't have it:
```bash
npm install -g pnpm
```

## 🚀 Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Run Development Server

```bash
pnpm dev
```

The application will open automatically in your browser at `http://localhost:3000`

### 3. Build for Production

```bash
pnpm build
```

This will create an optimized production build in the `dist` directory.

### 4. Preview Production Build

```bash
pnpm preview
```

## 📁 Project Structure

```
precision-auto-repair/
├── public/
│   └── wrench.svg          # Favicon
├── src/
│   ├── components/
│   │   ├── Header.tsx      # Navigation header
│   │   ├── Hero.tsx        # Hero section
│   │   ├── Services.tsx    # Services grid
│   │   ├── About.tsx       # About section
│   │   ├── Testimonials.tsx # Customer reviews
│   │   ├── Contact.tsx     # Contact form
│   │   └── Footer.tsx      # Footer
│   ├── App.tsx             # Main app component
│   ├── main.tsx            # Application entry point
│   ├── index.css           # Global styles
│   └── vite-env.d.ts       # Vite type definitions
├── index.html              # HTML template
├── package.json            # Project dependencies
├── tsconfig.json           # TypeScript configuration
├── vite.config.ts          # Vite configuration
├── tailwind.config.js      # Tailwind CSS configuration
├── postcss.config.js       # PostCSS configuration
└── README.md               # This file
```

## 🧪 Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm preview` - Preview production build
- `pnpm lint` - Run ESLint
- `pnpm type-check` - Run TypeScript type checking

## 🎨 Customization

### Colors

Edit `tailwind.config.js` to customize the color scheme:

```javascript
theme: {
  extend: {
    colors: {
      primary: '#1e40af',    // Blue
      secondary: '#dc2626',  // Red
      accent: '#f59e0b',     // Amber
    },
  },
}
```

### Content

Update the content in each component file:
- **Company Name**: Search for "Precision Auto" and replace
- **Contact Info**: Edit `src/components/Contact.tsx` and `src/components/Footer.tsx`
- **Services**: Modify the services array in `src/components/Services.tsx`
- **Testimonials**: Update testimonials in `src/components/Testimonials.tsx`

### Images

Replace the Unsplash image URLs with your own images:
- Hero section: `src/components/Hero.tsx`
- About section: `src/components/About.tsx`
- Contact section: `src/components/Contact.tsx`

## 🌐 Deployment

### Netlify

1. Build the project: `pnpm build`
2. Deploy the `dist` folder to Netlify

### Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Run: `vercel`

### Traditional Hosting

1. Build the project: `pnpm build`
2. Upload the contents of the `dist` folder to your web server

## 📄 License

This project is licensed under the MIT License.

## 🤝 Support

For questions or support, please contact:
- Email: info@precisionauto.com
- Phone: (555) 123-4567

---

Built with ❤️ using React + TypeScript + Vite + Tailwind CSS
