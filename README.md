# Crowvex

Modern Shopify store management platform with a powerful Node.js backend and beautiful React frontend.

## Features

- **Multi-Store Management**: Connect and manage multiple Shopify stores from one dashboard
- **Order Tracking**: Real-time order synchronization and management
- **Product Management**: View and manage products across all connected stores
- **Dark Mode**: Full dark mode support with smooth transitions
- **Modern UI**: Bold, professional design with purposeful animations
- **Real-time Sync**: Automatic synchronization with Shopify stores
- **Secure Authentication**: JWT-based authentication with role-based access

## Project Structure

```
Crowvex-app/
├── api/          # Node.js + Express + PostgreSQL backend
└── client/       # React + Tailwind CSS frontend
```

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database (or NeonDB account)
- Shopify Partner account (for connecting stores)

### Backend Setup

1. Navigate to the API directory:
```bash
cd api
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your database credentials and Shopify app credentials.

4. Run database migrations:
```bash
npm run migrate
```

5. Start the development server:
```bash
npm run dev
```

API will be available at `http://localhost:3000`
- Health check: `http://localhost:3000/api/health`
- API documentation: `http://localhost:3000/api-docs`

### Frontend Setup

1. Navigate to the client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

4. Start the development server:
```bash
npm run dev
```

Frontend will be available at `http://localhost:5173`

## Tech Stack

### Backend
- **Node.js + Express**: Server framework
- **PostgreSQL**: Database (NeonDB compatible)
- **Sequelize ORM**: Database management
- **Shopify API**: Integration with Shopify stores
- **JWT**: Authentication
- **Zod**: Schema validation
- **Winston**: Logging
- **Swagger/OpenAPI**: API documentation

### Frontend
- **React 19**: UI library with latest features
- **Tailwind CSS 4**: Utility-first styling with custom theme
- **React Router 7**: Client-side routing
- **Axios**: HTTP client
- **Vite**: Build tool and dev server
- **Context API**: State management

## Design System

### Color Palette
- **Primary**: #14213d (Prussian Blue)
- **Accent**: #fca311 (Orange)
- **Text**: #000000 (Black)
- **Background**: #ffffff (White) / #0a1128 (Dark)
- **Secondary**: #e5e5e5 (Alabaster Grey)

### Key Features
- Responsive design for all devices
- WCAG 2.1 AA accessibility compliance
- Skeleton loaders for smooth UX
- Toast notifications for feedback
- Smooth animations and transitions

## Development

### Backend Development
```bash
cd api
npm run dev          # Start dev server
npm run test         # Run tests
npm run lint         # Lint code
```

### Frontend Development
```bash
cd client
npm run dev          # Start dev server
npm run build        # Production build
npm run preview      # Preview production build
npm run lint         # Lint code
```

## Production Deployment

### Backend
```bash
cd api
npm run build        # If applicable
npm start           # Production server
```

### Frontend
```bash
cd client
npm run build       # Creates optimized production build in dist/
```

Deploy the `dist/` folder to your hosting provider (Vercel, Netlify, etc.)

## API Documentation

Full API documentation is available at `http://localhost:3000/api-docs` when running the backend server.

## Environment Variables

### Backend (.env)
```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_products,read_orders
APP_URL=http://localhost:3000
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:3000/api
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

ISC
