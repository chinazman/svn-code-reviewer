import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'SVN代码审核系统',
  description: '基于AI的SVN代码审核工具',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className="font-sans">
        {children}
      </body>
    </html>
  )
}