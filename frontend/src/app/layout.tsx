export const metadata = {
  title: 'DocumentOS — Business Document Intelligence',
  description: 'OCR extraction, confidence review, versioning, retention, and audit history'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#090d16', color: '#e2e8f0', fontFamily: 'Inter, system-ui, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
