import { ThemeToggle } from "./ThemeToggle";
import { motion } from "framer-motion";

export function AuthLayout({ children, title, subtitle, bullets }) {
  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-primary">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-card dark:to-muted" />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-accent/20 blur-[100px]" />
        <div className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-full bg-accent/15 blur-[80px]" />

        <div className="relative z-10 flex flex-col justify-center px-12 lg:px-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent font-bold text-accent-foreground text-lg">
                C
              </div>
              <span className="text-2xl font-bold text-primary-foreground">
                Crowvex
              </span>
            </div>
          </motion.div>

          <motion.h1
            className="text-3xl lg:text-4xl font-bold text-primary-foreground mb-3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {title}
          </motion.h1>

          <motion.p
            className="text-primary-foreground/70 text-lg mb-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {subtitle}
          </motion.p>

          <div className="space-y-4">
            {bullets.map((bullet, i) => (
              <motion.div
                key={i}
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.3 + i * 0.1 }}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 text-accent">
                  {bullet.icon}
                </div>
                <span className="text-primary-foreground/90 text-sm font-medium">
                  {bullet.text}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col">
        <div className="flex justify-end p-4">
          <ThemeToggle />
        </div>
        <div className="flex-1 flex items-center justify-center px-6 pb-12">
          <motion.div
            className="w-full max-w-md"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            {children}
          </motion.div>
        </div>
        <div className="text-center pb-6 px-4">
          <p className="text-xs text-muted-foreground">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
