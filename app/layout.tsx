import "./globals.css";

export const metadata = {
  title: "Pro-Air Supplies Quick Order",
  description: "Order app – submits PDF via email."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">{children}</div>
      </body>
    </html>
  );
}
