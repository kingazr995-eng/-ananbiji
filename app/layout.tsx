import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AI笔记应用',
  description: 'AI对话和笔记管理应用',
};

export const viewport = {
  themeColor: '#0070f3',
};

export default function RootLayout({
  children,
}: { 
  children: React.ReactNode 
}) {
  return (
    <html lang="zh-CN">
      <head>
        {/* PWA相关 */}
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="theme-color" content="#0070f3" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="AI笔记" />
      </head>
      <body className={inter.className}>
        {children}
        {/* 深色/浅色模式检测 */}
        <script dangerouslySetInnerHTML={{
          __html: `
            // 检测系统颜色模式
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            function updateDarkMode() {
              document.documentElement.classList.toggle('dark', mediaQuery.matches);
            }
            
            // 初始化
            updateDarkMode();
            
            // 监听系统颜色模式变化
            mediaQuery.addEventListener('change', updateDarkMode);
          `
        }} />
        {/* 注册Service Worker */}
        <script dangerouslySetInnerHTML={{
          __html: `
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', () => {
                navigator.serviceWorker.register('/service-worker.js')
                  .then(registration => {
                    console.log('Service Worker registered with scope:', registration.scope);
                  })
                  .catch(error => {
                    console.error('Service Worker registration failed:', error);
                  });
              });
            }
          `
        }} />
      </body>
    </html>
  );
}