import { Link } from 'react-router-dom';
import { Logo, ThemeToggle } from '../components/brand';
import { Button } from '../components/ui';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <Logo />
      <div>
        <p className="text-6xl font-extrabold text-purple-700 dark:text-purple-400">404</p>
        <h1 className="mt-2 text-xl font-semibold">Page not found</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">The page you’re looking for doesn’t exist.</p>
      </div>
      <Link to="/">
        <Button>Back to home</Button>
      </Link>
    </div>
  );
}
