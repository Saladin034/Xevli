declare module 'react-router-dom' {
  import * as React from 'react';
  export const BrowserRouter: React.ComponentType<{ children?: React.ReactNode }>;
  export const Routes: React.ComponentType<{ children?: React.ReactNode }>;
  export const Route: React.ComponentType<{ path?: string; element?: React.ReactNode; index?: boolean; children?: React.ReactNode }>;
  export const Link: React.ComponentType<{ to: string; children?: React.ReactNode; className?: string }>;
  export const Outlet: React.ComponentType;
  export function useLocation(): { pathname: string };
  export function useParams<T = any>(): T;
}

declare module 'react-router' {
  export * from 'react-router-dom';
}

declare module '*.css' {
  const content: string;
  export default content;
}