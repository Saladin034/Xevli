import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function Layout() {
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
        <footer className="border-t border-gray-200 dark:border-gray-700/60 px-6 py-3 text-center text-sm text-gray-500 dark:text-gray-400">
          Business or donations: <a href="https://mail.google.com/mail/?view=cm&fs=1&to=bhaifurqan240@gmail.com" target="_blank" rel="noopener noreferrer" className="text-primary-600 dark:text-primary-400 hover:underline">bhaifurqan240@gmail.com</a>
        </footer>
      </div>
    </div>
  );
}

