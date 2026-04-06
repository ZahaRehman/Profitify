# Crowvex Client

Modern, production-ready frontend for the Crowvex Shopify management platform.

## Features

- **Modern UI/UX**: Bold design with Prussian Blue and Orange accent colors
- **Dark Mode**: Full dark mode support with smooth transitions
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Toast Notifications**: Non-intrusive feedback system
- **Skeleton Loaders**: Smooth loading states for better UX
- **Animations**: Moderate, purposeful animations that enhance usability
- **Accessibility**: WCAG 2.1 AA compliant with proper ARIA labels
- **Production Ready**: Optimized, clean code following best practices

## Technology Stack

- **React 19**: Latest React with concurrent features
- **Tailwind CSS 4**: Utility-first CSS framework with custom theme
- **React Router 7**: Client-side routing
- **Axios**: HTTP client for API requests
- **Vite**: Fast build tool and dev server

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
client/
├── src/
│   ├── components/
│   │   ├── ui/           # Reusable UI components
│   │   ├── Toast.jsx     # Toast notification container
│   │   └── PrivateRoute.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── ToastContext.jsx
│   ├── hooks/
│   │   ├── useTheme.js
│   │   └── useToast.js
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   └── Dashboard.jsx
│   ├── services/
│   │   ├── api.js
│   │   └── shopify.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── public/
├── index.html
├── vite.config.js
└── package.json
```

## Design System

### Color Palette

- **Primary**: #14213d (Prussian Blue) - Headers, navigation, primary UI
- **Accent**: #fca311 (Orange) - CTAs only (5-10% usage for impact)
- **Text**: #000000 (Black) - Primary text
- **Background**: #ffffff (White) - Light mode backgrounds
- **Secondary**: #e5e5e5 (Alabaster Grey) - Secondary backgrounds

### Dark Mode

- **Background**: #0a1128
- **Surface**: #14213d
- **Elevated**: #1a2947
- **Border**: #2d3e5f
- **Text**: #e5e5e5

### Components

All components are built with:
- Consistent spacing and sizing
- Smooth transitions
- Hover and focus states
- Loading states
- Error handling
- Accessibility features

## Environment Variables

Create a `.env` file in the client directory:

```env
VITE_API_URL=http://localhost:3000/api
```

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Performance

- Code splitting with React lazy loading
- Optimized animations (transform and opacity only)
- Efficient re-renders with React memoization
- Small bundle size

## Accessibility

- Semantic HTML
- ARIA labels and roles
- Keyboard navigation
- Focus management
- Screen reader support
- Proper color contrast ratios
